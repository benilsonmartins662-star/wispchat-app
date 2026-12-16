# WispChat — virar aplicativo de verdade 📱

Este projeto transforma o WispChat (o app de conversas) num aplicativo
Android de verdade, que instala no celular como um APK. É tudo de graça:
não precisa pagar nada, nem ter computador. Dá pra fazer tudo pelo celular.

O que você vai fazer, em resumo:

1. Criar uma conta grátis no GitHub.
2. Criar um repositório (uma pastinha na internet) com o nome `wispchat-app`.
3. Subir os arquivos deste projeto para lá.
4. Apertar um botão e esperar o GitHub montar o APK.
5. Baixar o APK e instalar no celular.

---

## Passo 1 — Criar a conta no GitHub

1. Abre o Chrome no celular e entra em **github.com**.
2. Toca em **Sign up** (criar conta).
3. Coloca seu e-mail, cria uma senha e escolhe um nome de usuário.
4. Confirma o e-mail que o GitHub mandar.
5. Pronto, a conta está criada. É grátis.

## Passo 2 — Criar o repositório

1. Já logado no GitHub, toca no **+** no canto de cima e depois em
   **New repository** (novo repositório).
2. Em **Repository name**, escreve: `wispchat-app`
3. Deixa marcado **Public** (público).
4. **NÃO** marca "Add a README file". Deixa desmarcado.
5. Toca em **Create repository** (criar repositório).

## Passo 3 — Subir os arquivos do projeto

Você vai subir os arquivos que estão na pasta `wispchat-app`, **menos**
a pasta `node_modules` e a pasta `android` (o GitHub cria essas duas
sozinho, não precisa subir).

1. Na página do repositório que acabou de criar, toca em
   **uploading an existing file** (enviar um arquivo existente).
2. Toca em **choose your files** (escolher arquivos) e escolhe estes
   arquivos da pasta `wispchat-app`:
   - `package.json`
   - `package-lock.json`
   - `capacitor.config.json`
   - `.gitignore`
   - `README.md`
3. Depois, cria a pasta `www` dentro do repositório (toca em **Add file**
   > **Create new file**, escreve `www/index.html` no nome e cola o
   conteúdo do arquivo `www/index.html` da pasta do projeto).
4. Faz o mesmo para a pasta `scripts` (arquivo `patch-manifest.js`).
5. Faz o mesmo para a pasta `.github/workflows` (arquivo `build-apk.yml`).
6. Em cada envio, toca no botão verde **Commit changes** (salvar).

> Dica: se aparecer a opção de arrastar a pasta inteira, é mais rápido.
> Mas subir arquivo por arquivo também funciona.

## Passo 4 — Fazer o GitHub montar o APK

1. Depois de subir tudo, toca na aba **Actions** no topo do repositório.
2. Toca em **Build APK** na lista da esquerda.
3. Toca em **Run workflow** (rodar) e depois no botão verde
   **Run workflow**.
4. Espera uns 5 a 10 minutos. Vai aparecer um ✔️ verde quando terminar.
   (Se aparecer ❌ vermelho, me manda um print que eu arrumo.)

## Passo 5 — Baixar e instalar o APK no celular

1. Com o ✔️ verde, abre a execução que terminou e desce até
   **Artifacts**.
2. Toca em **wispchat-apk** para baixar. Vai baixar um arquivo `.zip`.
3. Abre o arquivo `.zip` e toca no arquivo `app-debug.apk` que está
   dentro dele.
4. O celular vai perguntar se pode instalar apps de fora da Play Store.
   Toca em **Permitir** / **Instalar apps desconhecidos** e depois em
   **Instalar**.
5. Pronto! O ícone do **WispChat** aparece na tela do celular. É só abrir
   e entrar com seu e-mail e senha, igual no arquivo.

---

## Quando mudar alguma coisa no WispChat

Toda vez que tiver uma versão nova do WispChat:

1. Substitui o arquivo `www/index.html` no GitHub pelo arquivo novo.
2. Vai na aba **Actions** > **Build APK** > **Run workflow**.
3. Espera terminar e baixa o APK novo.
4. Instala por cima do antigo (não precisa apagar nada, seus dados
   ficam salvos no Firebase).

## Perguntas comuns

**Precisa pagar alguma coisa?**
Não. GitHub, Actions e o APK são grátis.

**Meus amigos também precisam instalar o APK?**
Sim, para usar o app. Mas as conversas, grupos e status ficam salvos
no Firebase, então nada se perde.

**O app pede microfone e câmera?**
Sim, na primeira vez que for gravar áudio ou tirar foto. É só tocar
em **Permitir**. Dentro do app o microfone funciona melhor do que
abrindo o arquivo no visualizador do WhatsApp.

**O que é `node_modules` e `android` que não precisa subir?**
São pastas que o GitHub cria sozinho na hora de montar o APK. Se você
subir elas por engano, não quebra nada, só demora mais.
