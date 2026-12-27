# Ligar o painel administrativo

Os logins ficam no Firebase Authentication e as edições no Firestore. Quem decide se alguém pode gravar é o servidor do Firebase, pelas regras de `firestore.rules`, e não a tela.

## 1. Criar o projeto
1. Entre em <https://console.firebase.google.com> e crie um projeto. O plano gratuito (Spark) basta. O Google Analytics é dispensável.

## 2. Ativar o login
1. Em **Authentication**, clique em **Começar** e ative **E-mail/senha**. Deixe os outros métodos desligados.
2. Nas configurações do Authentication, procure as ações do usuário e **desmarque a criação de contas** ("Enable create (sign-up)"). Assim ninguém cria perfil por fora. Se a opção não aparecer no seu projeto, a lista do passo 5 continua impedindo qualquer edição.

## 3. Criar o banco
1. Em **Firestore Database**, crie o banco **(default)** em **modo de produção**, na região **southamerica-east1 (São Paulo)**. A região não pode ser trocada depois.
2. Na aba **Regras**, apague tudo, cole o conteúdo de [`firestore.rules`](../firestore.rules) e publique.

## 4. Criar o perfil do administrador
1. Em **Authentication > Usuários**, adicione o e-mail e uma senha forte.
2. Copie o **UID** que aparece na lista.

## 5. Dar a permissão
1. Em **Firestore > Dados**, crie a coleção `administradores`.
2. No **ID do documento**, cole o UID. Adicione o campo `nome` (texto) e salve.

Para outro administrador, repita os passos 4 e 5. Para **retirar** o acesso, apague o documento em `administradores`: o próximo salvamento já é recusado. Depois apague o usuário no Authentication.

## 6. Ligar o site
1. Em **Configurações do projeto > Geral**, adicione um app da **Web**.
2. Copie `projectId` e `apiKey` para `src/data/firebase.json`.

Esses dois dados são públicos por natureza: identificam o projeto, não dão acesso a nada. **Nunca** coloque no repositório senhas nem o arquivo de conta de serviço (chave privada).

Opcional: no Google Cloud Console, em **APIs e serviços > Credenciais**, limite essa chave aos endereços `https://yofernandesz.github.io/*` e às APIs Identity Toolkit, Token Service e Cloud Firestore.

## O que o administrador pode mudar

| Campo | Onde aparece |
| --- | --- |
| Descrição | cartão e página do produto |
| Observação do produto | destaque no produto, como "Estamos sem morango" |
| Observação do grupo | acima das opções, como "Até 4, opcional" |
| Valor e valor sem desconto | cartão, sacola e pedido |
| Valores por tamanho e adicionais | configurador, sacola e pedido |

Nomes, fotos, disponibilidade, limites, horários e taxa de entrega não são editáveis no painel.

## Limites
- Quem está com o site aberto vê a mudança ao voltar para a aba ou ao abrir o fechamento do pedido.
- Se o Firebase estiver fora do ar, o site usa a última versão vista naquele aparelho ou, na primeira visita, o catálogo importado.
- O plano gratuito permite um número limitado de leituras por dia; cada visita usa uma. Confira o limite atual no console.
