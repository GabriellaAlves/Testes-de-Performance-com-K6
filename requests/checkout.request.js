import http from 'k6/http';
import { check } from 'k6';
import { config } from '../config/environments.js';
import { checkoutDuration, orderCreatedCounter } from '../config/metrics.js';

export function addToCart(token, productId, quantity = 1) {
  const payload = JSON.stringify({ productId, quantity });
  const params = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    tags: { name: 'POST_CartItems', endpoint: '/cart/items' },
  };

  const res = http.post(`${config.baseUrl}/cart/items`, payload, params);

  check(res, {
    'Carrinho: status 201': (r) => r.status === 201,
  });

  return res;
}

export function createOrder(token) {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    tags: { name: 'POST_Orders', endpoint: '/orders_post' },
  };

  // POST /orders lê os itens diretamente do carrinho do usuário autenticado
  const res = http.post(`${config.baseUrl}/orders`, null, params);
  checkoutDuration.add(res.timings.duration);

  const ok = check(res, {
    'Checkout (POST /orders): status 201': (r) => r.status === 201,
  });

  if (ok) {
    orderCreatedCounter.add(1);
  }

  return res;
}

export function listOrders(token) {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    tags: { name: 'GET_Orders', endpoint: '/orders_get' },
  };

  const res = http.get(`${config.baseUrl}/orders`, params);

  check(res, {
    'Pedidos (GET /orders): status 200': (r) => r.status === 200,
  });

  return res;
}
