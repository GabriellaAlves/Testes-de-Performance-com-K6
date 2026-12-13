import { Trend, Rate, Counter } from 'k6/metrics';

// Métricas customizadas para monitorar gargalos específicos da API
export const checkoutDuration = new Trend('custom_checkout_duration', true);
export const productSearchDuration = new Trend('custom_product_search_duration', true);
export const loginSuccessRate = new Rate('custom_login_success_rate');
export const orderCreatedCounter = new Counter('custom_orders_created_total');
