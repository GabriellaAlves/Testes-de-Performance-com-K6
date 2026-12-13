// Geração dinâmica de dados únicos (evita colisão em cadastros)
export function generateUniqueUser() {
  const uniqueId = `${__VU}_${__ITER}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
  return {
    name: `QA User ${uniqueId}`,
    email: `qa.perf.${uniqueId}@test.com`,
    password: 'Password@123',
  };
}
