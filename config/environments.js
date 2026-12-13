const environments = {
  local: {
    baseUrl: 'http://localhost:3000',
  },
  staging: {
    baseUrl: 'http://127.0.0.1:3000',
  },
};

const currentEnv = __ENV.ENV || 'local';
export const config = {
  baseUrl: __ENV.BASE_URL || environments[currentEnv].baseUrl,
};
