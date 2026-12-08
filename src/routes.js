import React from 'react'

// Dashboard
const Dashboard = React.lazy(() => import('./views/dashboard/DashboardPage'))

// Administraci�n y Seguridad
const UsersPage = React.lazy(() => import('./views/users/UsersPage'))
const Roles = React.lazy(() => import('./views/roles/Roles'))
const RolePermissions = React.lazy(() => import('./views/role-permissions/RolePermissions'))
const Permissions = React.lazy(() => import('./views/permissions/Permissions'))

// Gesti�n Deportiva
const TeamsPage = React.lazy(() => import('./views/teams/TeamsPage'))
const TeamSportsPage = React.lazy(() => import('./views/team-sports/TeamSportsPage'))
const TournamentsPage = React.lazy(() => import('./views/tournaments/TournamentsPage'))
const TournamentOverviewPage = React.lazy(
  () => import('./views/tournament-overview/TournamentOverviewPage'),
)
const PlayersPage = React.lazy(() => import('./views/players/PlayersPage'))
const PlayerSkillsPage = React.lazy(() => import('./views/player-skills/PlayerSkillsPage'))
const ContractsPage = React.lazy(() => import('./views/contracts/ContractsPage'))
const RegistrationsPage = React.lazy(() => import('./views/registrations/RegistrationsPage'))
const PhasesPage = React.lazy(() => import('./views/phases/PhasesPage'))
const MatchesPage = React.lazy(() => import('./views/matches/MatchesPage'))
const PlayerProfilePage = React.lazy(() => import('./views/player-profile/PlayerProfilePage'))
const MatchResultsPage = React.lazy(() => import('./views/match-results/MatchResultsPage'))
const SeatingZonesPage = React.lazy(() => import('./views/seating-zones/SeatingZonesPage'))
const FanPaymentMethodsPage = React.lazy(
  () => import('./views/fan-payment-methods/FanPaymentMethodsPage'),
)

const TicketPurchasePage = React.lazy(() => import('./views/ticket-sales/TicketPurchasePage'))
const TicketPurchaseCheckoutPage = React.lazy(
  () => import('./views/ticket-sales/TicketPurchaseCheckoutPage'),
)
const TicketPurchaseResultPage = React.lazy(
  () => import('./views/ticket-sales/TicketPurchaseResultPage'),
)
const MyTicketsPage = React.lazy(() => import('./views/ticket-sales/MyTicketsPage'))
const VenuesPage = React.lazy(() => import('./views/venues/VenuesPage'))
const TournamentVenuesPage = React.lazy(
  () => import('./views/tournament-venues/TournamentVenuesPage'),
)
const FanTeamsPage = React.lazy(() => import('./views/fan-teams/FanTeamsPage'))
const MatchTrackingPage = React.lazy(
  () => import('./views/match-tracking/MatchTrackingPage'),
)
const ChatPage = React.lazy(() => import('./views/chat/ChatPage'))
const BetsPage = React.lazy(() => import('./views/bets/BetsPage'))
const BetsAdminPage = React.lazy(() => import('./views/bets/BetsAdminPage'))

export const routes = [
  { path: '/', exact: true, name: 'Inicio' },
  { path: '/dashboard', name: 'Dashboard', element: Dashboard },
  {
    path: '/users',
    name: 'Usuarios',
    element: UsersPage,
    permission: { method: 'GET', url: '/api/users' },
  },
  {
    path: '/roles',
    name: 'Roles',
    element: Roles,
    permission: { method: 'GET', url: '/api/roles' },
  },
  {
    path: '/role-permissions',
    name: 'Asignar Permisos',
    element: RolePermissions,
    permission: { method: 'GET', url: '/api/role-permissions' },
  },
  {
    path: '/permissions',
    name: 'Permisos',
    element: Permissions,
    permission: { method: 'GET', url: '/api/permissions' },
  },
  {
    path: '/teams',
    name: 'Equipos',
    element: TeamsPage,
    permission: { method: 'GET', url: '/teams' },
  },
  {
    path: '/team-sports',
    name: 'Equipos y Deportes',
    element: TeamSportsPage,
    permission: { method: 'GET', url: '/teams/{teamId}/sports' },
  },
  {
    path: '/tournaments',
    name: 'Torneos',
    element: TournamentsPage,
    permission: { method: 'GET', url: '/tournaments' },
  },
  {
    path: '/tournament-overview',
    name: 'Desarrollo del Torneo',
    element: TournamentOverviewPage,
    permission: { method: 'GET', url: '/tournaments/{id}/overview' },
  },
  {
    path: '/tournament-overview/:id',
    name: 'Desarrollo del Torneo',
    element: TournamentOverviewPage,
    permission: { method: 'GET', url: '/tournaments/{id}/overview' },
  },
  {
    path: '/players',
    name: 'Jugadores',
    element: PlayersPage,
    permission: { method: 'GET', url: '/players' },
  },
  {
    path: '/player-skills',
    name: 'Habilidades de Jugadores',
    element: PlayerSkillsPage,
    permission: { method: 'GET', url: '/players/{playerId}/skills' },
  },
  {
    path: '/contracts',
    name: 'Contratos',
    element: ContractsPage,
    permission: { method: 'GET', url: '/teams/{teamId}/players' },
  },
  {
    path: '/registrations',
    name: 'Inscripciones',
    element: RegistrationsPage,
    permission: { method: 'GET', url: '/tournaments/{tournamentId}/registrations' },
  },
  {
    path: '/finals',
    name: 'Fase final',
    element: PhasesPage,
    permission: { method: 'GET', url: '/finals' },
  },
  {
    path: '/matches',
    name: 'Partidos',
    element: MatchesPage,
    permission: { method: 'GET', url: '/matches' },
  },
  {
    path: '/seating-zones',
    name: 'Localidades',
    element: SeatingZonesPage,
    permission: { method: 'GET', url: '/seating-zones' },
  },
  {
    path: '/fan-payment-methods',
    name: 'Medios de pago',
    element: FanPaymentMethodsPage,
    permission: { method: 'GET', url: '/fan-payment-methods' },
  },
  {
    path: '/ticket-purchase',
    name: 'Comprar entrada',
    element: TicketPurchasePage,
    permission: { method: 'GET', url: '/matches' },
  },
  {
    path: '/ticket-purchase/result',
    name: 'Resultado del pago',
    element: TicketPurchaseResultPage,
    permission: { method: 'GET', url: '/matches' },
  },
  {
    path: '/ticket-purchase/:matchId',
    name: 'Comprar entrada',
    element: TicketPurchaseCheckoutPage,
    permission: { method: 'GET', url: '/matches' },
  },
  {
    path: '/my-tickets',
    name: 'Mis boletos',
    element: MyTicketsPage,
    permission: { method: 'GET', url: '/tickets' },
  },
  {
    path: '/player-profile',
    name: 'Perfil Deportivo',
    element: PlayerProfilePage,
    permission: { method: 'GET', url: '/players/{id}/profile' },
  },
  {
    path: '/player-profile/:id',
    name: 'Perfil Deportivo',
    element: PlayerProfilePage,
    permission: { method: 'GET', url: '/players/{id}/profile' },
  },
  {
    path: '/match-results',
    name: 'Resultados y Anotaciones',
    element: MatchResultsPage,
    permission: { method: 'GET', url: '/matches/{id}/scoring-events' },
  },
  {
    path: '/venues',
    name: 'Escenarios Deportivos',
    element: VenuesPage,
    permission: { method: 'GET', url: '/venues' },
  },
  {
    path: '/tournament-venues',
    name: 'Escenarios por Torneo',
    element: TournamentVenuesPage,
    permission: { method: 'GET', url: '/tournament-venues' },
  },
  {
    path: '/fan-teams',
    name: 'Equipos de Inter�s',
    element: FanTeamsPage,
    permission: { method: 'GET', url: '/fans/{fanId}/teams' },
  },
  {
    path: '/match-tracking',
    name: 'Seguimiento en Vivo',
    element: MatchTrackingPage,
    permission: { method: 'GET', url: '/matches/{matchId}/board' },
  },
  {
    path: '/match-tracking/:matchId',
    name: 'Seguimiento en Vivo',
    element: MatchTrackingPage,
    permission: { method: 'GET', url: '/matches/{matchId}/board' },
  },
  {
    path: '/chat',
    name: 'Chat',
    element: ChatPage,
    permission: { method: 'GET', url: '/chat/conversations' },
  },
  {
    path: '/bets',
    name: 'Apuestas',
    element: BetsPage,
    permission: { method: 'GET', url: '/bets/mine' },
  },
  {
    path: '/bets-admin',
    name: 'Gestión de Apuestas',
    element: BetsAdminPage,
    permission: { method: 'GET', url: '/matches/{matchId}/bets' },
  },
]

export default routes
