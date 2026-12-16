/**
 * WispChat — Cloud Function de notificação push (Firebase Functions 1ª geração).
 *
 * O que ela faz:
 *   Quando nasce uma mensagem nova em chats/{chatId}/messages/{messageId},
 *   manda uma notificação FCM para os outros participantes da conversa.
 *
 * Por que 1ª geração (e não 2ª):
 *   A 2ª geração roda sobre Cloud Run / Cloud Build / Artifact Registry e
 *   exige o plano Blaze (pago). O projeto ackerman-chat-9cd5f está no plano
 *   Spark (gratuito). A 1ª geração funciona no Spark, e o envio de FCM
 *   pelo firebase-admin fala só com APIs do Google, que são permitidas
 *   no Spark. Quando (e se) o projeto migrar para o Blaze, dá para
 *   reescrever para a 2ª geração sem mudar a lógica.
 *
 * Estrutura do Firestore que ela lê (a mesma que o app www/index.html grava):
 *   chats/{chatId}
 *     type: "direct" | "group"
 *     name: nome do grupo (só quando type = "group")
 *     members: [uid, uid, ...]
 *     memberNames: { uid: "Nome", ... }
 *   chats/{chatId}/messages/{messageId}
 *     senderId, senderName, ts, time
 *     type: "text" | "image" | "video" | "audio" | "sticker" | "doc"
 *     text (texto ou texto da figurinha brat), kind ("brat" na figurinha),
 *     dur (áudio), extra.kind ("poll" | "location" | "contact" | "doc"),
 *     deleted (true quando a mensagem foi apagada)
 *   users/{uid}
 *     fcmTokens: ["token...", ...]   <- o app ainda NÃO grava este campo!
 *     mutedChats: ["chatId", ...]    <- opcional, só vale se o app passar
 *                                        a sincronizar o silenciar no servidor
 *     notifsEnabled: true | false    <- opcional, padrão true
 *
 * ATENÇÃO — duas coisas que ainda NÃO existem no app e precisam existir
 * para a notificação chegar de verdade no celular:
 *   1. O app nunca salva o token FCM do aparelho em users/{uid}.fcmTokens.
 *      Sem token, a função não tem para quem enviar e só registra no log.
 *      O Trabalhador A precisa registrar o token (ex.: plugin
 *      @capacitor/push-notifications + firebase.messaging) e gravá-lo com
 *      arrayUnion em users/{uid}.fcmTokens.
 *   2. "Silenciar conversa" hoje vive só no celular (prefs.mutedChats no
 *      armazenamento local). A função NÃO consegue enxergar isso. Ela
 *      respeita users/{uid}.mutedChats e users/{uid}.notifsEnabled quando
 *      esses campos existem no Firestore — se o app passar a sincronizá-los,
 *      o silenciar passa a valer também no push. Enquanto isso não existe,
 *      uma conversa silenciada no celular ainda recebe o push do servidor.
 */

"use strict";

// API de 1ª geração: na firebase-functions v6 ela vive em "firebase-functions/v1"
// (o require principal é a API de 2ª geração, que exige Blaze).
const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();

const PREVIEW_MAX = 100;

/* Prévia do corpo igual à do app (função notifPreviewFor do index.html). */
function previewFor(msg) {
  if (!msg) return "Nova mensagem";
  if (msg.deleted) return "Mensagem apagada";
  if (msg.type === "image") return "Foto";
  if (msg.type === "video") return "Vídeo";
  if (msg.type === "audio") return "Áudio";
  if (msg.type === "sticker") {
    return "Figurinha" + (msg.kind === "brat" && msg.text ? ": " + msg.text : "");
  }
  if (msg.type === "doc" || (msg.extra && msg.extra.kind === "doc")) return "Documento";
  if (msg.extra && msg.extra.kind === "poll") return "Enquete";
  if (msg.extra && msg.extra.kind === "location") return "Localização";
  if (msg.extra && msg.extra.kind === "contact") return "Contato";
  const text = String(msg.text || "").replace(/\n/g, " ").trim();
  return text || "Nova mensagem";
}

function titleFor(chat, msg) {
  if (chat.type === "group" && chat.name) return String(chat.name);
  return String(msg.senderName || "WispChat");
}

function bodyFor(chat, msg) {
  const preview = previewFor(msg).slice(0, PREVIEW_MAX);
  if (chat.type === "group" && chat.name) {
    return (msg.senderName ? msg.senderName + ": " : "") + preview;
  }
  return preview;
}

exports.notifyNewMessage = functions.firestore
  .document("chats/{chatId}/messages/{messageId}")
  .onCreate(async (snap, context) => {
    const msg = snap.data() || {};
    const chatId = context.params.chatId;
    const messageId = context.params.messageId;

    if (!msg.senderId) {
      functions.logger.info("Mensagem sem senderId, ignorando.", { chatId, messageId });
      return null;
    }
    if (msg.deleted) return null;

    const chatSnap = await db.collection("chats").doc(chatId).get();
    if (!chatSnap.exists) {
      functions.logger.warn("Conversa não encontrada.", { chatId, messageId });
      return null;
    }
    const chat = chatSnap.data() || {};
    const members = Array.isArray(chat.members) ? chat.members : [];
    // Nunca notificar o próprio remetente.
    const recipients = members.filter((uid) => uid && uid !== msg.senderId);
    if (recipients.length === 0) return null;

    const title = titleFor(chat, msg);
    const body = bodyFor(chat, msg);

    // Lê os dados de cada destinatário de uma vez.
    const userSnaps = await db.getAll(...recipients.map((uid) => db.collection("users").doc(uid)));

    const sends = [];
    for (const userSnap of userSnaps) {
      const uid = userSnap.id;
      const user = userSnap.exists ? userSnap.data() || {} : {};

      // Desligado geral (só vale se o app sincronizar o campo no servidor).
      if (user.notifsEnabled === false) continue;
      // Conversa silenciada (só vale se o app sincronizar o campo no servidor).
      if (Array.isArray(user.mutedChats) && user.mutedChats.indexOf(chatId) !== -1) continue;

      const tokens = Array.isArray(user.fcmTokens)
        ? user.fcmTokens.filter((t) => typeof t === "string" && t.length > 0)
        : [];
      if (tokens.length === 0) {
        functions.logger.info("Destinatário sem token FCM.", { uid, chatId });
        continue;
      }

      sends.push(
        messaging
          .sendEachForMulticast({
            tokens,
            notification: { title, body },
            data: {
              chatId: String(chatId),
              messageId: String(messageId),
              type: "new_message",
              senderId: String(msg.senderId),
            },
            android: { priority: "high" },
            apns: { payload: { aps: { sound: "default" } } },
          })
          .then(async (res) => {
            functions.logger.info("FCM enviado.", {
              uid,
              chatId,
              success: res.successCount,
              failure: res.failureCount,
            });
            // Limpa tokens inválidos para não tentar de novo para sempre.
            const invalid = [];
            res.responses.forEach((r, i) => {
              if (
                !r.success &&
                r.error &&
                (r.error.code === "messaging/registration-token-not-registered" ||
                  r.error.code === "messaging/invalid-registration-token")
              ) {
                invalid.push(tokens[i]);
              }
            });
            if (invalid.length > 0) {
              await db
                .collection("users")
                .doc(uid)
                .update({
                  fcmTokens: admin.firestore.FieldValue.arrayRemove(...invalid),
                })
                .catch((e) =>
                  functions.logger.warn("Não consegui limpar token inválido.", { uid, error: e.message })
                );
            }
          })
      );
    }

    await Promise.all(sends);
    return null;
  });
