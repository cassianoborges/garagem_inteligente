# PRD — Módulo Mídia Social
**Produto:** Garagem Inteligente · AutoCastro  
**Versão:** 1.0  
**Status:** Rascunho  
**Autor:** CVCONSULTORIA  
**Data:** Julho 2026

---

## 1. Visão Geral

O módulo Mídia Social integra o app Garagem Inteligente ao Instagram Business, permitindo que a loja publique veículos do estoque diretamente no perfil, com controle de status por veículo, suporte a dois formatos de conteúdo (Post e Feed/Carrossel) e opção de publicação automática ao cadastrar um novo carro.

O objetivo central é eliminar o trabalho manual de trocar de app, montar o post e copiar informações do veículo — reduzindo de ~15 minutos para menos de 1 minuto o tempo de publicar um carro no Instagram.

---

## 2. Contexto e Problema

### Situação atual
O processo de publicar um veículo no Instagram da loja hoje é 100% manual:

1. Abrir o app e anotar dados do carro
2. Abrir a galeria e escolher fotos
3. Abrir o Instagram, criar post ou reel
4. Escrever o texto do post manualmente
5. Publicar — sem registro no sistema de que o carro foi postado

### Problemas identificados
- **Sem rastreabilidade:** não há como saber, dentro do app, quais carros já foram postados e quais não.
- **Retrabalho:** dados do veículo (preço, ano, modelo) precisam ser digitados novamente.
- **Inconsistência:** cada funcionário posta de formas diferentes, sem padrão visual ou de texto.
- **Tempo:** o processo consome aproximadamente 15 minutos por veículo quando feito corretamente.
- **Esquecimento:** carros novos frequentemente ficam dias sem postagem por falta de processo.

---

## 3. Objetivos

### Objetivo principal
Permitir que qualquer veículo ativo no estoque seja publicado no Instagram em menos de 1 minuto, com rastreamento de status visível na listagem de veículos.

### Objetivos secundários
- Padronizar o formato das publicações da loja
- Eliminar a necessidade de o vendedor trocar de app
- Oferecer publicação automática para novos cadastros
- Dar visibilidade ao gestor sobre o status social de todo o estoque

### Métricas de sucesso (6 meses após lançamento)
| Métrica | Meta |
|---|---|
| % de veículos ativos com pelo menos 1 post | ≥ 80% |
| Tempo médio para publicar um veículo | < 60 segundos |
| % de lojas usando auto-post ativo | ≥ 60% |
| Redução de erros de informação nos posts | 100% (dados vêm do sistema) |

---

## 4. Usuários-alvo

| Perfil | Papel | Necessidade principal |
|---|---|---|
| **Admin da loja** | Configura a integração com o Instagram | Conectar conta, definir padrões e ver status geral |
| **Vendedor** | Publica veículos manualmente | Postar rápido, sem retrabalho de digitação |
| **Gerente** | Acompanha o estoque | Ver quais carros ainda não foram postados |

---

## 5. User Stories

### Epic 1 — Status de publicação
> **US-01** Como vendedor, quero ver diretamente no card do veículo se ele já foi publicado como Post ou Feed, para não publicar em duplicata sem querer.

> **US-02** Como gerente, quero filtrar os veículos por status de publicação (postados / pendentes), para identificar rapidamente o que ainda falta divulgar.

### Epic 2 — Publicação manual
> **US-03** Como vendedor, quero selecionar um veículo e escolher publicá-lo como Post (foto única) ou Feed (carrossel), para ter controle sobre o formato de cada publicação.

> **US-04** Como vendedor, quero que o texto do post seja gerado automaticamente com os dados do veículo (modelo, ano, preço, descrição), para não precisar digitar nada.

> **US-05** Como vendedor, quero poder programar uma publicação para um horário específico, para postar nos melhores momentos do dia sem precisar estar no app.

### Epic 3 — Publicação automática
> **US-06** Como admin, quero ativar um modo de publicação automática, para que cada novo veículo cadastrado seja postado automaticamente no Instagram sem ação manual.

> **US-07** Como admin, quero definir o tipo padrão da publicação automática (Post ou Feed), para manter consistência visual no perfil da loja.

### Epic 4 — Configurações da integração
> **US-08** Como admin, quero inserir o Business ID e o Access Token do Instagram nas configurações do app, para conectar a conta da loja à integração.

> **US-09** Como admin, quero testar a conexão antes de salvar, para saber se as credenciais estão corretas antes de começar a usar.

> **US-10** Como admin, quero receber um alerta quando o token do Instagram estiver próximo de vencer (60 dias), para renovar antes de perder a integração.

---

## 6. Funcionalidades Requeridas

### 6.1 Indicadores de status nos cards de veículo

**Onde:** tela de listagem de Veículos (Ativos e Inativos)

**Comportamento:**
- Cada card exibe badges no canto superior direito da imagem
- Badge azul `Post` quando houver publicação no formato foto única
- Badge roxo `Feed` quando houver publicação no formato carrossel
- Texto cinza `Não postado` quando não houver nenhuma publicação
- Um veículo pode ter ambos os badges simultaneamente (postado nos dois formatos)
- Ao clicar no badge, abre diretamente a tela de gerenciamento de publicação daquele veículo

**Critérios de aceite:**
- [ ] Badge visível sem sobrepor informações essenciais do card
- [ ] Status atualizado em tempo real após publicação
- [ ] Ambos os badges exibidos quando aplicável
- [ ] Tap no badge navega para a tela de publicação do veículo

---

### 6.2 Hub Mídia Social (nova aba)

**Onde:** nova aba "Social" no bottom navigation bar (entre Leads e Arena)

**Comportamento:**

**Cabeçalho:**
- Ícone e nome do Instagram conectado (@handle)
- Ícone de engrenagem que abre as Configurações

**Cards de resumo (3 métricas):**
- Total de veículos postados
- Total de veículos pendentes
- Total de veículos no estoque

**Toggle de auto-post global:**
- Liga/desliga publicação automática para todos os novos cadastros
- Exibe status atual ("Ativo" / "Inativo")

**Filtros:**
- Todos | Postados | Pendentes

**Lista de veículos:**
- Foto em miniatura + modelo + preço + ano
- Badges de status (Post / Feed / Pendente)
- Tap leva à tela de publicação do veículo

**Critérios de aceite:**
- [ ] Métricas calculadas em tempo real com base no banco de dados
- [ ] Filtros funcionando sem reload de página
- [ ] Toggle de auto-post reflete estado salvo nas configurações
- [ ] Scroll infinito ou paginação na lista

---

### 6.3 Tela de publicação de veículo

**Onde:** acessada via hub ou via badge no card

**Conteúdo:**

**Header do veículo:**
- Foto principal, modelo, placa, ano, cor, preço

**Seleção de tipo:**
- `Post` — foto única; mostra o toggle de auto-post individual
- `Feed` — carrossel; exibe seletor de até 10 fotos do veículo (drag para reordenar)

**Texto da publicação:**
- Gerado automaticamente com template configurável: modelo, ano, câmbio, motor, cor, preço, link de contato
- Campo editável antes de publicar
- Contador de caracteres (máximo 2.200 no Instagram)

**Agendamento (opcional):**
- Data e hora de publicação
- Padrão: "Publicar agora"

**Status atual:**
- Exibe data/hora das publicações anteriores daquele veículo por tipo

**Ações:**
- `Publicar agora` — envia imediatamente via API
- `Programar publicação` — agenda para data/hora selecionada

**Critérios de aceite:**
- [ ] Geração automática de texto funciona com todos os campos do cadastro
- [ ] Seleção e reordenação de fotos no modo Feed funciona
- [ ] Feedback visual de sucesso/erro após tentativa de publicação
- [ ] Publicação agendada aparece no status do veículo como "Agendado · [data]"

---

### 6.4 Configurações da integração Instagram

**Onde:** acessada via ícone de engrenagem no hub ou via menu de configurações do app

**Campos:**

| Campo | Tipo | Obrigatório | Obs. |
|---|---|---|---|
| Instagram Business Account ID | Texto | Sim | Obtido no Meta Business Suite |
| Access Token | Senha (mascarado) | Sim | Token de longa duração (60 dias) |

**Indicador de status:**
- `Conectado` (verde) com handle da conta quando credenciais válidas
- `Erro de conexão` (vermelho) com descrição do problema
- `Token expirando em X dias` (amarelo) quando faltarem menos de 10 dias

**Configurações de publicação:**

| Configuração | Tipo | Padrão |
|---|---|---|
| Post automático ao cadastrar veículo | Toggle | Desativado |
| Tipo padrão do auto-post | Post / Feed | Post |
| Template de texto da publicação | Textarea | Template padrão |

**Ações:**
- `Salvar configurações`
- `Testar conexão` — faz uma chamada de validação à API sem publicar nada
- `Revogar acesso` — apaga as credenciais salvas

**Critérios de aceite:**
- [ ] Token nunca exibido em texto plano na interface
- [ ] Botão "Testar conexão" dá feedback em menos de 3 segundos
- [ ] Alerta de token expirando aparece no dashboard do app (não só nas configurações)
- [ ] Revogar acesso exige confirmação e apaga token do banco

---

## 7. Requisitos Não-Funcionais

| Requisito | Detalhe |
|---|---|
| **Performance** | Publicação concluída em menos de 5 segundos em conexão 4G |
| **Segurança** | Access Token armazenado criptografado no banco; nunca trafega em log |
| **Disponibilidade** | Falha da API do Instagram não derruba o app; exibe erro amigável |
| **Escalabilidade** | Fila de publicação suporta múltiplos posts simultâneos (ex: batch de novos cadastros) |
| **Offline** | Publicações agendadas disparam mesmo se o app não estiver aberto |

---

## 8. Requisitos Técnicos

### 8.1 API utilizada
Instagram Graph API (Meta for Developers)

Documentação: https://developers.facebook.com/docs/instagram-api

### 8.2 Tipo de conta necessária
Instagram Business Account vinculada a uma Facebook Page e a um Meta Business Suite.

Conta pessoal ou Creator não suporta a API de publicação de conteúdo.

### 8.3 Permissões necessárias

| Permissão | Uso |
|---|---|
| `instagram_content_publish` | Criar posts e carrosséis via API |
| `instagram_basic` | Verificar dados da conta |
| `pages_read_engagement` | Validar vinculação com Facebook Page |

### 8.4 Fluxo de publicação via API

**Post (foto única):**
1. Upload da imagem para URL pública acessível (CDN ou storage temporário)
2. `POST /v21.0/{ig-user-id}/media` com `image_url` e `caption`
3. `POST /v21.0/{ig-user-id}/media_publish` com `creation_id` retornado
4. Salvar `post_id` no banco vinculado ao veículo

**Feed / Carrossel:**
1. Upload de cada imagem para URL pública
2. `POST /v21.0/{ig-user-id}/media` com `image_url` e `is_carousel_item: true` para cada foto
3. `POST /v21.0/{ig-user-id}/media` com `media_type: CAROUSEL`, `children: [ids]` e `caption`
4. `POST /v21.0/{ig-user-id}/media_publish` com `creation_id`
5. Salvar `post_id` no banco

### 8.5 Limites da API (rate limits)

| Limite | Valor |
|---|---|
| Posts por conta por dia | 50 |
| Fotos por carrossel | 2–10 |
| Tamanho mínimo da imagem | 320x320 px |
| Tamanho máximo do arquivo | 8 MB |
| Formatos aceitos | JPG, PNG |
| Expiração do Access Token | 60 dias (token de longa duração) |

### 8.6 Estrutura de dados (novas colunas/tabela)

**Tabela `veiculo_social_posts`:**

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | UUID | PK |
| `veiculo_id` | UUID FK | Referência ao veículo |
| `tipo` | ENUM (`post`, `feed`) | Tipo de publicação |
| `instagram_post_id` | VARCHAR | ID retornado pela API |
| `status` | ENUM (`publicado`, `agendado`, `erro`) | Status |
| `publicado_em` | TIMESTAMP | Data/hora de publicação |
| `agendado_para` | TIMESTAMP NULL | Null se publicado imediatamente |
| `erro_detalhe` | TEXT NULL | Mensagem de erro da API se houver |
| `created_at` | TIMESTAMP | Criação do registro |

**Tabela `config_instagram` (por conta/loja):**

| Campo | Tipo | Descrição |
|---|---|---|
| `loja_id` | UUID FK | |
| `business_id` | VARCHAR | Instagram Business Account ID |
| `access_token_enc` | TEXT | Token criptografado (AES-256) |
| `token_expira_em` | DATE | Para alertas de renovação |
| `auto_post_ativo` | BOOLEAN | Toggle global |
| `tipo_padrao` | ENUM (`post`, `feed`) | Padrão do auto-post |
| `template_texto` | TEXT | Template de caption |

### 8.7 Serviço de agendamento
Publicações agendadas devem ser processadas por um job no backend (ex: cron a cada 5 minutos verificando `agendado_para <= NOW()` com `status = 'agendado'`). Não depender do app estar aberto.

---

## 9. Template de Texto Padrão

```
🚗 {MODELO} {ANO}

Motor: {MOTOR}
Câmbio: {CAMBIO}
Cor: {COR}
KM: {KM}

💰 R$ {PRECO}

📍 {CIDADE}
📞 {TELEFONE_LOJA}

🔗 Consulte nosso estoque completo no link da bio!

#{TAG_MODELO} #{TAG_MARCA} #multimarcas #carros #veiculosusados
```

O template é editável nas configurações. Campos entre `{}` são substituídos automaticamente.

---

## 10. Tratamento de Erros

| Cenário | Comportamento no app |
|---|---|
| Token expirado | Toast de erro + badge vermelho no hub + alerta no dashboard |
| Rate limit atingido (50 posts/dia) | Toast informando limite e data de reset |
| Imagem fora do tamanho/formato | Validação antes de enviar + mensagem orientando o usuário |
| Conta desconectada do Meta | Toast + redireciona para Configurações |
| Timeout da API (>10s) | Retry automático 1x; se falhar, toast de erro com opção "Tentar novamente" |
| Veículo sem fotos cadastradas | Botão de publicar desabilitado + mensagem "Adicione fotos ao veículo primeiro" |

---

## 11. Fora do Escopo — v1

Os itens abaixo foram conscientemente excluídos da primeira versão para manter o escopo controlado:

- Publicação no Facebook
- Publicação no TikTok
- Stories e Reels do Instagram
- Analytics e insights de engajamento dentro do app (curtidas, alcance, etc.)
- Gerenciamento de comentários das publicações
- Múltiplas contas Instagram por loja
- Editor visual de imagens (filtros, marca d'água automática)
- Relatórios de desempenho de publicações

Esses itens entram na avaliação para v2 com base no feedback dos usuários da v1.

---

## 12. Riscos e Mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Meta altera política de API e revoga permissões | Média | Alto | Monitorar changelog da API; manter contato com suporte Meta |
| Token vence sem renovação e publicações param | Alta | Alto | Alertas proativos 10 dias antes do vencimento; lembrete push |
| Loja não tem conta Business no Instagram | Alta | Alto | Tela de onboarding com guia de conversão de conta |
| Rate limit atingido em batch de cadastros | Baixa | Médio | Fila com espaçamento de 30s entre posts; informar usuário |
| Imagens do estoque com qualidade/resolução inadequada | Média | Médio | Validação de imagem antes do envio com feedback claro |
| Falha na API durante horário de pico | Baixa | Baixo | Retry automático + agendamento redistribuído |

---

## 13. Fases de Implementação

### Fase 1 — MVP (4–6 semanas)
- [ ] Integração base com Instagram Graph API
- [ ] Configurações: Business ID + Access Token + teste de conexão
- [ ] Publicação manual: Post (foto única) com texto automático
- [ ] Status badge nos cards de veículo
- [ ] Hub Mídia Social básico com lista e filtros

### Fase 2 — Expansão (3–4 semanas após Fase 1)
- [ ] Publicação manual: Feed / Carrossel com seleção de fotos
- [ ] Auto-post ao cadastrar veículo
- [ ] Agendamento de publicações
- [ ] Alerta de token expirando
- [ ] Template de texto editável

### Fase 3 — Qualidade (2–3 semanas após Fase 2)
- [ ] Retry automático em caso de falha
- [ ] Log de publicações por veículo (histórico)
- [ ] Guia de onboarding (conta Business)
- [ ] Testes automatizados do fluxo de publicação

---

## 14. Dependências Externas

| Dependência | Responsável | Risco |
|---|---|---|
| Meta Business Suite ativo | Cliente (AutoCastro) | Médio |
| Instagram Business Account vinculado | Cliente | Alto |
| Imagens dos veículos em CDN público | Infraestrutura CVCONSULTORIA | Baixo |
| Serviço de jobs/cron no backend | Dev backend | Baixo |
| Aprovação do app no Meta (se necessário) | CVCONSULTORIA | Médio |

---

## 15. Referências

- Instagram Graph API Docs: https://developers.facebook.com/docs/instagram-api
- Content Publishing Guide: https://developers.facebook.com/docs/instagram-api/guides/content-publishing
- Rate Limits: https://developers.facebook.com/docs/graph-api/overview/rate-limiting
- Token de Longa Duração: https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived

---

*Documento gerado por CVCONSULTORIA · Versão 1.0 · Julho 2026*  
*Revisão pendente aprovação stakeholders AutoCastro*
