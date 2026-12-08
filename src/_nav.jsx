import React from 'react'
import CIcon from '@coreui/icons-react'
import { CNavItem, CNavTitle } from '@coreui/react'
import {
  cilSpeedometer,
  cilUser,
  cilPeople,
  cilLockLocked,
  cilStar,
  cilNotes,
  cilFindInPage,
  cilClipboard,
  cilLayers,
  cilMediaPlay,
  cilCheckCircle,
  cilShieldAlt,
  cilBasketball,
  cilCalendar,
  cilSitemap,
  cilLocationPin,
  cilWallet,
  cilCart,
  cilList,
  cilMap,
  cilHeart,
  cilCompass,
  cilChatBubble,
  cilMoney,
  cilBalanceScale,
} from '@coreui/icons'
import authService from './services/authService'
import { canAccessRoute } from './utils/routeAccess'

const _nav = [
  {
    component: CNavItem,
    name: 'Dashboard',
    to: '/dashboard',
    icon: <CIcon icon={cilSpeedometer} customClassName="nav-icon" />,
  },
  {
    component: CNavTitle,
    name: 'Administración y Seguridad',
  },
  {
    component: CNavItem,
    name: 'Usuarios',
    to: '/users',
    icon: <CIcon icon={cilUser} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/api/users' },
  },
  {
    component: CNavItem,
    name: 'Roles',
    to: '/roles',
    icon: <CIcon icon={cilPeople} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/api/roles' },
  },
  {
    component: CNavItem,
    name: 'Asignar Permisos',
    to: '/role-permissions',
    icon: <CIcon icon={cilLockLocked} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/api/role-permissions' },
  },
  {
    component: CNavItem,
    name: 'Permisos',
    to: '/permissions',
    icon: <CIcon icon={cilLockLocked} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/api/permissions' },
  },
  {
    component: CNavTitle,
    name: 'Gestión Deportiva',
  },
  {
    component: CNavItem,
    name: 'Equipos',
    to: '/teams',
    icon: <CIcon icon={cilShieldAlt} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/teams' },
  },
  {
    component: CNavItem,
    name: 'Equipos y Deportes',
    to: '/team-sports',
    icon: <CIcon icon={cilBasketball} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/teams/{teamId}/sports' },
  },
  {
    component: CNavItem,
    name: 'Torneos',
    to: '/tournaments',
    icon: <CIcon icon={cilCalendar} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/tournaments' },
  },
  {
    component: CNavItem,
    name: 'Desarrollo del Torneo',
    to: '/tournament-overview',
    icon: <CIcon icon={cilSitemap} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/tournaments/{id}/overview' },
  },
  {
    component: CNavItem,
    name: 'Jugadores',
    to: '/players',
    icon: <CIcon icon={cilUser} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/players' },
  },
  {
    component: CNavItem,
    name: 'Habilidades de Jugadores',
    to: '/player-skills',
    icon: <CIcon icon={cilStar} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/players/{playerId}/skills' },
  },
  {
    component: CNavItem,
    name: 'Contratos',
    to: '/contracts',
    icon: <CIcon icon={cilNotes} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/teams/{teamId}/players' },
  },
  {
    component: CNavItem,
    name: 'Inscripciones',
    to: '/registrations',
    icon: <CIcon icon={cilClipboard} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/tournaments/{tournamentId}/registrations' },
  },
  {
    component: CNavItem,
    name: 'Fase final',
    to: '/finals',
    icon: <CIcon icon={cilLayers} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/finals' },
  },
  {
    component: CNavItem,
    name: 'Partidos',
    to: '/matches',
    icon: <CIcon icon={cilMediaPlay} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/matches' },
  },
  {
    component: CNavItem,
    name: 'Localidades',
    to: '/seating-zones',
    icon: <CIcon icon={cilLocationPin} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/seating-zones' },
  },
  {
    component: CNavItem,
    name: 'Medios de pago',
    to: '/fan-payment-methods',
    icon: <CIcon icon={cilWallet} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/fan-payment-methods' },
  },
  {
    component: CNavTitle,
    name: 'Boletos',
  },
  {
    component: CNavItem,
    name: 'Comprar entrada',
    to: '/ticket-purchase',
    icon: <CIcon icon={cilCart} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/matches' },
  },
  {
    component: CNavItem,
    name: 'Mis boletos',
    to: '/my-tickets',
    icon: <CIcon icon={cilList} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/tickets' },
  },
  {
    component: CNavItem,
    name: 'Perfil Deportivo',
    to: '/player-profile',
    icon: <CIcon icon={cilFindInPage} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/players/{id}/profile' },
  },
  {
    component: CNavItem,
    name: 'Resultados y Anotaciones',
    to: '/match-results',
    icon: <CIcon icon={cilCheckCircle} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/matches/{id}/scoring-events' },
  },
  {
    component: CNavItem,
    name: 'Escenarios Deportivos',
    to: '/venues',
    icon: <CIcon icon={cilLocationPin} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/venues' },
  },
  {
    component: CNavItem,
    name: 'Escenarios por Torneo',
    to: '/tournament-venues',
    icon: <CIcon icon={cilMap} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/tournament-venues' },
  },
  {
    component: CNavItem,
    name: 'Equipos de Interés',
    to: '/fan-teams',
    icon: <CIcon icon={cilHeart} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/fans/{fanId}/teams' },
  },
  {
    component: CNavItem,
    name: 'Seguimiento en Vivo',
    to: '/match-tracking',
    icon: <CIcon icon={cilCompass} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/matches/{matchId}/board' },
  },
  {
    component: CNavItem,
    name: 'Chat',
    to: '/chat',
    icon: <CIcon icon={cilChatBubble} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/chat/conversations' },
  },
  {
    component: CNavItem,
    name: 'Apuestas',
    to: '/bets',
    icon: <CIcon icon={cilMoney} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/bets/mine' },
  },
  {
    component: CNavItem,
    name: 'Gestión de Apuestas',
    to: '/bets-admin',
    icon: <CIcon icon={cilBalanceScale} customClassName="nav-icon" />,
    permission: { method: 'GET', url: '/matches/{matchId}/bets' },
  },
]

// Menú ya filtrado según los permisos del usuario (sin la propiedad "permission").
// Llámalo cuando se dibuje el menú, no al cargar el archivo, para que use el token actual.
export const getNav = () => {
  const visible = _nav.filter((item) => canAccessRoute(item, authService))

  // Si un título quedó sin ningún ítem debajo, también se quita.
  return visible
    .filter((item, index) => {
      if (item.component !== CNavTitle) return true
      const next = visible[index + 1]
      return Boolean(next) && next.component !== CNavTitle
    })
    .map(({ permission, ...item }) => item)
}

export default _nav
