import http from 'k6/http';
import { check } from 'k6';
import { config } from '../config/environments.js';
import { productSearchDuration } from '../config/metrics.js';

export function listAllProducts(token) {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    tags: { name: 'GET_Products', endpoint: '/products' },
  };

  const res = http.get(`${config.baseUrl}/products`, params);

  check(res, {
    'Produtos: status 200': (r) => r.status === 200,
    'Produtos: lista não vazia': (r) => {
      try {
        const body = r.json();
        return Array.isArray(body.items) && body.items.length > 0;
      } catch (e) {
        return false;
      }
    },
  });

  return res;
}

export function searchProducts(token, searchTerm) {
  const params = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    tags: { name: 'GET_SearchProducts', endpoint: '/search/products' },
  };

  const res = http.get(`${config.baseUrl}/search/products?q=${encodeURIComponent(searchTerm)}`, params);
  productSearchDuration.add(res.timings.duration);

  check(res, {
    'Busca Produtos: status 200': (r) => r.status === 200,
  });

  return res;
}
