import { redirect } from 'next/navigation';

export default function AdminRoot() {
  // Check if user is authenticated
  const isAuthenticated = typeof window !== 'undefined' && localStorage.getItem('admin-auth') === 'true';
  
  if (isAuthenticated) {
    redirect('/dashboard');
  } else {
    redirect('/login');
  }
}
