import http from 'k6/http';
import { check } from 'k6';
import { config } from '../config/environments.js';
import { loginSuccessRate } from '../config/metrics.js';

export function registerUser(userData) {
  const payload = JSON.stringify(userData);
  const params = {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'POST_AuthRegister', endpoint: '/auth/register' },
  };

  const res = http.post(`${config.baseUrl}/auth/register`, payload, params);

  check(res, {
    'Cadastro: status 201': (r) => r.status === 201,
    'Cadastro: usuário retornado': (r) => r.json('user.id') !== undefined,
  });

  return res;
}

export function loginUser(email, password) {
  const payload = JSON.stringify({ email, password });
  const params = {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'POST_AuthLogin', endpoint: '/auth/login' },
  };

  const res = http.post(`${config.baseUrl}/auth/login`, payload, params);

  const isSuccess = check(res, {
    'Login: status 200': (r) => r.status === 200,
    'Login: token retornado': (r) => r.json('token') !== undefined,
  });

  loginSuccessRate.add(isSuccess);

  return res.json('token');
}
