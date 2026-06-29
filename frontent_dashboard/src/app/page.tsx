import { redirect } from 'next/navigation';

export default function HomePage() {
  redirect('/login'); // دائمًا إعادة التوجيه إلى login
}