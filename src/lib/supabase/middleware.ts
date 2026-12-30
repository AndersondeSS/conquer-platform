import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  // Protected routes
  const isAuthPage = request.nextUrl.pathname.startsWith('/login') || 
    request.nextUrl.pathname.startsWith('/registro') ||
    request.nextUrl.pathname.startsWith('/recuperar-senha')
  const isAdminPage = request.nextUrl.pathname.startsWith('/admin')
  const isAlunoPage = request.nextUrl.pathname.startsWith('/aluno')

  if (!user && (isAdminPage || isAlunoPage)) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  if (user && (isAuthPage || isAdminPage || isAlunoPage)) {
    const { data: profile } = await supabase.from('profiles').select('role, is_active').eq('id', user.id).maybeSingle()
    if (profile?.is_active === false) {
      if (isAuthPage) return supabaseResponse
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.search = '?erro=bloqueado'
      return NextResponse.redirect(url)
    }
    const isStudent = profile?.role === 'student'
    if (isStudent && isAdminPage) {
      const url = request.nextUrl.clone()
      url.pathname = '/aluno'
      return NextResponse.redirect(url)
    }
    if (isStudent && isAlunoPage && !request.nextUrl.pathname.startsWith('/aluno/financeiro')) {
      const { data: st } = await supabase.from('students').select('access_locked').eq('profile_id', user.id).maybeSingle()
      if (st?.access_locked) {
        const url = request.nextUrl.clone()
        url.pathname = '/aluno/financeiro'
        url.search = ''
        return NextResponse.redirect(url)
      }
    }
    if (isAuthPage && !request.nextUrl.searchParams.get('erro')) {
      const url = request.nextUrl.clone()
      url.pathname = isStudent ? '/aluno' : '/admin'
      return NextResponse.redirect(url)
    }
  }

  return supabaseResponse
}
