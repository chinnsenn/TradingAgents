import { redirect } from 'next/navigation'

// ==================== 首页重定向到Dashboard ====================
// 将根路径"/"重定向到"/dashboard"，使dashboard成为应用的首屏
export default function Home() {
  // 执行301重定向到dashboard页面
  redirect('/dashboard')
}
