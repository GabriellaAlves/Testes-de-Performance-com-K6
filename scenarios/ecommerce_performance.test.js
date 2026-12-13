import { sleep, group } from 'k6';
import { SharedArray } from 'k6/data';
import { sloThresholds } from '../config/thresholds.js';
import { generateUniqueUser } from '../helpers/data.helper.js';
import { registerUser, loginUser } from '../requests/auth.request.js';
import { listAllProducts, searchProducts } from '../requests/products.request.js';
import { addToCart, createOrder, listOrders } from '../requests/checkout.request.js';

// 1. Leitura de massa externa via SharedArray (Data-Driven Test)
const searchTerms = new SharedArray('searchTerms', function () {
  return JSON.parse(open('../data/products.json'));
});

export const options = {
  thresholds: sloThresholds,
  scenarios: {
    // 2. Modelo Fechado (Closed Model): carga baseada em Usuários Virtuais (VUs)
    // Inclui Ramp-up, Platô e Ramp-down (stages)
    closed_model_checkout_flow: {
      executor: 'ramping-vus',
      exec: 'completeUserJourney',
      startVUs: 1,
      stages: [
        { duration: '20s', target: 10 }, // Ramp-up até 10 VUs
        { duration: '40s', target: 10 }, // Platô mantendo 10 VUs
        { duration: '15s', target: 0 },  // Ramp-down até 0 VUs
      ],
      gracefulRampDown: '5s',
    },

    // 3. Modelo Aberto (Open Model): carga baseada em Throughput (taxa de chegada / iterações por segundo)
    open_model_catalog_browsing: {
      executor: 'ramping-arrival-rate',
      exec: 'catalogBrowsingFlow',
      startRate: 2,
      timeUnit: '1s',
      preAllocatedVUs: 10,
      maxVUs: 50,
      stages: [
        { duration: '20s', target: 15 }, // Ramp-up para 15 reqs/s
        { duration: '40s', target: 15 }, // Platô de 15 reqs/s
        { duration: '15s', target: 0 },  // Ramp-down
      ],
    },
  },
};

// 4. Função setup(): executada 1 vez antes dos testes para preparar estado/dados globais
export function setup() {
  const adminUser = {
    name: 'Setup Seed User',
    email: `setup.admin.${Date.now()}@test.com`,
    password: 'Password@123',
  };

  registerUser(adminUser);
  const setupToken = loginUser(adminUser.email, adminUser.password);
  const productsRes = listAllProducts(setupToken);

  let availableProductIds = [1];
  try {
    const body = productsRes.json();
    if (body && Array.isArray(body.items) && body.items.length > 0) {
      // Filtra produtos com estoque alto para evitar 409 (Estoque insuficiente) durante o teste
      const inStock = body.items.filter((p) => p.stock > 50).map((p) => p.id);
      if (inStock.length > 0) {
        availableProductIds = inStock;
      } else {
        availableProductIds = body.items.map((p) => p.id);
      }
    }
  } catch (e) {
    // fallback para id 1
  }

  return {
    setupToken,
    availableProductIds,
  };
}

// Fluxo 1 (Modelo Fechado): Cadastro único -> Login -> Carrinho -> Checkout -> Consulta de Pedidos
export function completeUserJourney(data) {
  let token = null;

  group('01. Cadastro Dinâmico e Autenticação', function () {
    const uniqueUser = generateUniqueUser();
    registerUser(uniqueUser);
    sleep(0.5); // Think time

    token = loginUser(uniqueUser.email, uniqueUser.password);
    sleep(0.5);
  });

  group('02. Consulta, Carrinho e Checkout (Reaproveitamento de Dados)', function () {
    const activeToken = token || data.setupToken;
    const productsRes = listAllProducts(activeToken);

    let productId = data.availableProductIds[__VU % data.availableProductIds.length];
    try {
      const body = productsRes.json();
      if (body && Array.isArray(body.items)) {
        const candidates = body.items.filter((p) => p.stock > 10);
        if (candidates.length > 0) {
          productId = candidates[(__VU + __ITER) % candidates.length].id;
        }
      }
    } catch (e) {}

    sleep(0.5); // Think time

    addToCart(activeToken, productId, 1);
    sleep(0.5);

    createOrder(activeToken);
    sleep(0.5);

    listOrders(activeToken);
    sleep(0.5);
  });
}

// Fluxo 2 (Modelo Aberto): Navegação e busca orientada a dados (SharedArray)
export function catalogBrowsingFlow(data) {
  const randomItem = searchTerms[Math.floor(Math.random() * searchTerms.length)];

  group('03. Busca de Produtos (Data-Driven)', function () {
    listAllProducts(data.setupToken);
    sleep(0.5);
    searchProducts(data.setupToken, randomItem.term);
  });
}
