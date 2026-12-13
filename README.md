# Desafio de Testes de Performance com K6 — E-commerce API

Projeto de automação de testes de performance construído com **k6** sobre a API [`ecommerce_performance_lab_api`](https://github.com/tiagotaq/ecommerce_performance_lab_api), estruturado de forma modular e configurado para validar os SLOs definidos (**latência média < 400ms** e **taxa de erro < 1%**).

---

## Estrutura do Projeto

```text
ecommerce-k6-performance-challenge/
├── config/
│   ├── environments.js                 # Gerenciamento de URLs por variável de ambiente
│   ├── metrics.js                      # Definição de métricas customizadas (Trend, Rate, Counter)
│   └── thresholds.js                   # Critérios de aceite (SLOs: avg < 400ms e falhas < 1%)
├── data/
│   └── products.json                   # Massa externa para Data-Driven Testing
├── helpers/
│   └── data.helper.js                  # Gerador de dados únicos (usuários/e-mails dinâmicos)
├── requests/
│   ├── auth.request.js                 # Requisições de cadastro (/auth/register) e login (/auth/login)
│   ├── products.request.js             # Requisições de listagem (/products) e busca (/search/products)
│   └── checkout.request.js             # Requisições de carrinho (/cart/items) e pedidos (/orders)
├── scenarios/
│   └── ecommerce_performance.test.js   # Orquestração dos cenários (Modelo Fechado e Aberto)
├── package.json                        # Scripts de execução e exportação do Web Dashboard
└── README.md                           # Documentação técnica e mapeamento dos conceitos
```

---

## Mapeamento dos Conceitos Aplicados no Código

Abaixo está a localização exata de cada conceito exigido no desafio:

| Conceito | Arquivo(s) | Onde e como foi aplicado |
| :--- | :--- | :--- |
| **Ramp-up e Ramp-down (`stages`)** | `scenarios/ecommerce_performance.test.js` | Dentro de `options.scenarios`, ambos os executores possuem a propriedade `stages` configurando subida gradual de carga (ramp-up), sustentação (platô) e redução gradual (ramp-down). |
| **Think Time (`sleep`)** | `scenarios/ecommerce_performance.test.js` | Chamadas `sleep(0.5)` nas funções `completeUserJourney` e `catalogBrowsingFlow` para simular o tempo de pausa/leitura de um usuário real entre requisições. |
| **Checks** | `requests/auth.request.js`, `requests/products.request.js`, `requests/checkout.request.js` | Uso da função `check(res, { ... })` após cada chamada HTTP para validar status codes (`200`, `201`) e estrutura do payload retornado (ex.: presença de `token` ou array `items`). |
| **Thresholds** | `config/thresholds.js` e `scenarios/ecommerce_performance.test.js` | Definidos no objeto `sloThresholds` (`http_req_failed: ['rate<0.01']` e `http_req_duration: ['avg<400']`) e importados em `options.thresholds` para validar automaticamente os SLOs da API. |
| **Geração dinâmica de dados únicos** | `helpers/data.helper.js` | A função `generateUniqueUser()` combina `__VU`, `__ITER`, `Date.now()` e `Math.random()` para gerar nomes e e-mails exclusivos a cada iteração, evitando conflito (`409 Conflict`) no cadastro (`POST /auth/register`). |
| **Reaproveitamento de dados entre requests** | `scenarios/ecommerce_performance.test.js` (`completeUserJourney` e `setup`) | O `token` JWT extraído da resposta de `loginUser()` é armazenado em variável e injetado no cabeçalho `Authorization: Bearer <token>` das requests seguintes (`listAllProducts`, `addToCart`, `createOrder`, `listOrders`), além do `productId` extraído de `GET /products` ser reutilizado no carrinho. |
| **Variáveis de ambiente** | `config/environments.js` | Leitura de `__ENV.ENV` e `__ENV.BASE_URL` para alternar dinamicamente o alvo do teste sem alterar o código-fonte (ex.: `k6 run -e BASE_URL=http://localhost:3000 ...`). |
| **Leitura de massa externa (`SharedArray`)** | `data/products.json` e `scenarios/ecommerce_performance.test.js` | Uso de `new SharedArray('searchTerms', ...)` no escopo de inicialização para carregar `data/products.json` uma única vez em memória compartilhada e alimentar buscas dinâmicas em `GET /search/products?q=...`. |
| **Uso da função `setup()`** | `scenarios/ecommerce_performance.test.js` | A função exportada `setup()` executa antes dos VUs iniciarem, criando um usuário base, autenticando-o e mapeando `availableProductIds` com estoque disponível, retornando esse objeto para ser consumido pelos cenários. |
| **Métricas customizadas** | `config/metrics.js` e `requests/*.request.js` | Criação de `Trend` (`custom_checkout_duration`, `custom_product_search_duration`), `Rate` (`custom_login_success_rate`) e `Counter` (`custom_orders_created_total`) para medir isoladamente gargalos críticos do e-commerce. |
| **Carga com Modelo Fechado (Closed Model)** | `scenarios/ecommerce_performance.test.js` | Cenário `closed_model_checkout_flow` utilizando o executor `ramping-vus`, onde a carga é controlada pelo número fixo/escalonado de Usuários Virtuais simultâneos executando o fluxo completo de compra. |
| **Carga com Modelo Aberto (Open Model)** | `scenarios/ecommerce_performance.test.js` | Cenário `open_model_catalog_browsing` utilizando o executor `ramping-arrival-rate`, onde a carga é orientada por throughput (`startRate` e `target` em requisições/iterações por segundo), independentemente do tempo de resposta da API. |
| **Modularização de testes** | Todo o repositório (`config/`, `helpers/`, `requests/`, `scenarios/`, `data/`) | Separação clara de responsabilidades: configurações/SLOs isolados das chamadas HTTP (`requests/`), utilitários de massa (`helpers/`) e orquestração de carga (`scenarios/`). |

---

## Como Executar o Projeto

### 1. Pré-requisitos
* **k6** instalado ([Guia oficial](https://k6.io/docs/get-started/installation/)).
* API **`ecommerce_performance_lab_api`** rodando localmente (padrão `http://localhost:3000`).

### 2. Comandos de Execução

Crie a pasta `reports` antes de exportar o dashboard HTML (caso não exista):

```bash
mkdir -p reports
```

**Executar o teste e gerar o arquivo HTML do Web Dashboard (Entregável 2):**
```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/dashboard-report.html k6 run scenarios/ecommerce_performance.test.js
```

**Executar apontando para outra URL via variável de ambiente:**
```bash
k6 run -e BASE_URL=http://localhost:3000 scenarios/ecommerce_performance.test.js
```
