export const isOperatorRole = (role?: string) =>
  role === 'CENTRE_OPERATOR' || role === 'DISTRICT_ADMIN' || role === 'SUPER_ADMIN';
