# Pelas Nações na Mídia

Portal estático com Cloudflare Pages Functions. Envie os arquivos à raiz do repositório. Framework None, comando de build vazio, saída `.`. Use integração Git (não upload direto de ZIP no painel Pages, que não compila Functions).

## Publicação de conteúdo
- Intensivo: preserva o endereço existente que reúne as duas partes; não foram fornecidos links separados.
- Sessions: acrescente objetos `{title: 'Session 01', url: 'https://...'}` à lista em `assets/sessions.js`.
- Central: mantém os dois links Notion existentes.
- Diretoria: rota independente `/diretoria/`, protegida por validação de JWT Cloudflare Access. Não há consultorias publicadas.

## Ativar acesso reservado
1. No Cloudflare Zero Trust, crie aplicação Access para o domínio publicado e caminho `/diretoria*`. Configure política Allow somente para os e-mails autorizados da direção, sem Bypass.
2. Nas configurações Pages, adicione variáveis `ACCESS_TEAM_DOMAIN` (ex.: equipe.cloudflareaccess.com, sem https) e `ACCESS_AUD` (Application Audience da aplicação Access). Configure produção e ambientes de preview conforme necessário.
3. Faça novo deploy e teste acesso autorizado e não autorizado, inclusive pelo domínio pages.dev e previews. A Function rejeita tokens ausentes, inválidos ou de outra aplicação e retorna 503 quando não configurada.
4. Não coloque conteúdo confidencial no repositório público, nem no código da Function. Para publicar consultorias, use armazenamento privado com autorização no servidor ou links com controle de acesso próprio. A rota está preparada, mas ainda não contém integração com armazenamento privado.

## Limitações
Links externos preservados do pacote original; não foram fornecidos endereços das sessões adicionais ou consultorias. A configuração Cloudflare Access e o teste em produção dependem do administrador da conta Cloudflare.
