# Kuruma na web — como colocar no ar

Este pacote é a versão do Kuruma que funciona **fora do Claude**: qualquer pessoa abre um link, entra com **Google** ou **Microsoft (Hotmail/Outlook)** e instala o app na tela inicial do celular. Cada pessoa tem os próprios dados, separados.

Tudo aqui é gratuito para uso pequeno. Você vai precisar de uma conta Google (para o Firebase), uma conta Microsoft (só para o botão da Microsoft) e uma conta no GitHub (para hospedar o site).

| Arquivo | Para que serve |
|---|---|
| `index.html` | O app inteiro |
| `firebase-config.js` | **Você preenche** no passo 3 |
| `kuruma-nuvem.js` | Login e nuvem (não precisa mexer) |
| `firestore.rules` | Regras de segurança do banco (passo 2) |
| `manifest.webmanifest`, `sw.js`, `icon-*.png`, `apple-touch-icon.png` | Deixam o app instalável e funcionando sem internet |
| `privacidade.html` | Política de privacidade (**preencha** seu nome, e-mail e data) |

---

## Passo 1 — Guarde seus dados atuais

No Kuruma do Claude, abra **Dados › Baixar backup (.json)**. Você vai usar esse arquivo no passo 6.

## Passo 2 — Crie o projeto no Firebase

1. Entre em **console.firebase.google.com** com sua conta Google e clique em **Criar projeto**. Nome: `kuruma`. O Google Analytics pode ficar desligado.
2. **Login com Google:** menu **Criação › Authentication › Começar › Método de login › Google › Ativar**. Escolha seu e-mail de suporte e salve.
3. **Banco de dados:** menu **Criação › Firestore Database › Criar banco de dados**. Escolha **modo de produção** e o local **southamerica-east1 (São Paulo)**.
4. **Regras de segurança:** ainda no Firestore, abra a aba **Regras**, apague o que estiver lá, cole todo o conteúdo do arquivo `firestore.rules` e clique em **Publicar**. É isso que garante que ninguém veja os dados de ninguém.

### Login com Microsoft (Hotmail/Outlook) — opcional, mas você pediu

1. No Firebase: **Authentication › Método de login › Microsoft**. Deixe essa tela aberta: ela mostra um **URL de callback** (algo como `https://kuruma-xxxx.firebaseapp.com/__/auth/handler`). Copie.
2. Em outra aba, entre em **portal.azure.com** com sua conta Microsoft (Hotmail/Outlook serve). Procure **Microsoft Entra ID › Registros de aplicativo › Novo registro**.
   - Nome: `Kuruma`
   - Tipos de conta: **Contas em qualquer diretório organizacional e contas pessoais da Microsoft**
   - URI de redirecionamento: tipo **Web**, cole o URL de callback do Firebase. Clique em **Registrar**.
3. Na página do registro, copie o **ID do aplicativo (cliente)**.
4. Vá em **Certificados e segredos › Novo segredo do cliente**, crie e copie o **Valor** (aparece uma vez só).
5. Volte ao Firebase, cole o ID e o segredo na tela da Microsoft, ative e salve.

## Passo 3 — Ligue o app ao seu Firebase

1. No Firebase, clique na engrenagem **› Configurações do projeto › Seus apps › ícone `</>` (Web)**. Apelido: `Kuruma`. Não precisa marcar Hosting. Clique em **Registrar app**.
2. Aparece um bloco `firebaseConfig = { apiKey: ..., authDomain: ..., ... }`.
3. Abra o arquivo `firebase-config.js` num editor de texto (Bloco de Notas serve) e troque cada `COLE_AQUI...` pelo valor correspondente.
4. Em `donoEmail`, coloque **o e-mail com que você vai entrar**. Essa conta é a dona do app e nunca vê o cadastro inicial. Salve o arquivo.

Esses valores não são senha: podem ficar públicos no site. Quem protege os dados são as regras do passo 2.

## Passo 4 — Coloque o site no ar (GitHub Pages)

1. Crie uma conta em **github.com** (se ainda não tiver).
2. Clique em **New repository**. Nome: `kuruma`. Marque **Public** e clique em **Create repository**.
3. Na página do repositório, clique em **uploading an existing file** (ou **Add file › Upload files**) e arraste **todos os arquivos desta pasta**. Clique em **Commit changes**.
4. Vá em **Settings › Pages**. Em *Source*, escolha **Deploy from a branch**, branch **main**, pasta **/ (root)** e clique em **Save**.
5. Depois de um ou dois minutos aparece o endereço: `https://SEU-USUARIO.github.io/kuruma/`.

## Passo 5 — Autorize o endereço no Firebase

No Firebase: **Authentication › Configurações › Domínios autorizados › Adicionar domínio** e coloque `SEU-USUARIO.github.io` (sem `https://` e sem `/kuruma`). Sem isso o login dá o erro “endereço não autorizado”.

## Passo 6 — Entre e traga seus dados

1. Abra o endereço do passo 4 e entre com o e-mail que você colocou em `donoEmail`.
2. Vá em **Dados › Importar arquivo .json** e escolha o backup do passo 1. Pronto: seu Kuruma está igual ao do Claude.

## Passo 7 — Instale no celular

- **Android (Chrome):** abra o endereço, toque no menu **⋮** e em **Instalar app** (ou **Adicionar à tela inicial**).
- **iPhone (Safari):** toque em **Compartilhar** e em **Adicionar à Tela de Início**.

Agora é só mandar o link para quem quiser usar. Cada pessoa entra com a própria conta e passa pelo cadastro da Mika.

---

## O que funciona diferente da versão do Claude

- **Busca automática** de FIPE, taxas do Banco Central e preço da ANP: na versão do Claude, quem buscava era o app do computador. Aqui os valores são digitados, ou colados na aba Taxas do BC. Dá para automatizar depois com um pequeno servidor.
- **Fotos dos carros:** ficam só no aparelho em que foram colocadas.
- **Aba Dados:** ganhou **Sair da conta** e **Apagar minha conta**, que a LGPD exige.

## Quando o app mudar

Quando eu fizer mudanças no Kuruma do Claude, eu gero um `index.html` novo. Basta subir só esse arquivo no GitHub (**Add file › Upload files**, substituindo o antigo).

## Antes de divulgar para muita gente

- Preencha nome, e-mail e data em `privacidade.html`.
- Pesquise no site do INPI se a marca “Kuruma” está livre na sua categoria.
