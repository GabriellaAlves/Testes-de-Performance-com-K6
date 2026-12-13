// SLOs exigidos:
// - Latência/Duração média (avg) das requests de até 400ms
// - Taxa de erros (http_req_failed) inferior a 1% (0.01)
export const sloThresholds = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['avg<400', 'p(95)<800'],
  // Thresholds específicos por endpoint para evidenciar violações de SLO
  'http_req_duration{endpoint:/products}': ['avg<400'],
  'http_req_duration{endpoint:/search/products}': ['avg<400'],
  'http_req_failed{endpoint:/orders_post}': ['rate<0.01'],
  'http_req_failed{endpoint:/orders_get}': ['rate<0.01'],
  custom_checkout_duration: ['avg<400'],
  custom_product_search_duration: ['avg<400'],
  custom_login_success_rate: ['rate>0.99'],
};
