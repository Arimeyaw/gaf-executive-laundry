export function getRoleHomeRoute(role?: string): string {
  switch (role) {
    case 'CUSTOMER': return '/customer/dashboard'
    case 'ADMIN': return '/admin/dashboard'
    case 'MANAGER': return '/manager/dashboard/overview'
    case 'STAFF': return '/staff/dashboard'
    case 'DELIVERY_AGENT': return '/delivery/dashboard'
    default: return '/'
  }
}
