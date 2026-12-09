import { ChevronsUpDown, CircleUser, FolderOpen, FolderTree, LayoutDashboard, LogOut, Users, UsersRound } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import Logo from '@/components/Logo'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { useAuth } from '@/hooks/useAuth'
import { ROLE } from '@/lib/labels'

const MAIN = [
  { to: '/', label: 'Przegląd', icon: LayoutDashboard, exact: true },
  { to: '/pliki', label: 'Pliki', icon: FolderOpen },
]

const ADMIN = [
  { to: '/udzialy', label: 'Udziały', icon: FolderTree },
  { to: '/grupy', label: 'Grupy', icon: UsersRound },
  { to: '/uzytkownicy', label: 'Użytkownicy', icon: Users },
]

function NavItems({ items }) {
  const { pathname } = useLocation()
  const { setOpenMobile } = useSidebar()

  return (
    <SidebarMenu>
      {items.map(({ to, label, icon: Icon, exact }) => (
        <SidebarMenuItem key={to}>
          <SidebarMenuButton
            asChild
            isActive={exact ? pathname === to : pathname === to || pathname.startsWith(`${to}/`)}
            tooltip={label}
          >
            <Link to={to} onClick={() => setOpenMobile(false)}>
              <Icon />
              <span>{label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  )
}

function UserMenu() {
  const { user, logout } = useAuth()
  const { setOpenMobile } = useSidebar()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton size="lg" className="data-open:bg-sidebar-accent">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm font-semibold text-primary uppercase">
            {user.username.slice(0, 2)}
          </span>
          <span className="grid min-w-0 flex-1 text-left leading-tight">
            <span className="truncate font-medium">{user.username}</span>
            <span className="truncate text-xs text-muted-foreground">{ROLE[user.role]}</span>
          </span>
          <ChevronsUpDown className="ml-auto" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-48">
        <DropdownMenuLabel className="truncate">{user.username}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/konto" onClick={() => setOpenMobile(false)}>
            <CircleUser /> Konto i bezpieczeństwo
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={logout}>
          <LogOut /> Wyloguj
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default function AppSidebar() {
  const { isAdmin } = useAuth()

  return (
    <Sidebar>
      <SidebarHeader className="gap-1 px-3 py-3">
        <Logo className="text-base" />
        <p className="truncate pl-10 text-xs text-muted-foreground" title="Serwer, z którym jesteś połączony">
          {window.location.hostname}
        </p>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <NavItems items={MAIN} />
          </SidebarGroupContent>
        </SidebarGroup>
        {isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>Administracja</SidebarGroupLabel>
            <SidebarGroupContent>
              <NavItems items={ADMIN} />
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <UserMenu />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
