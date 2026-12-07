import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CBadge } from "@coreui/react";
import CIcon from "@coreui/icons-react";
import { cilPlus, cilReload } from "@coreui/icons";
import { Fan, FanTeam } from "../../models/FanTeam";
import { Team } from "../../models/Team";
import { User } from "../../models/User";
import { IFanService } from "../../services/interfaces/IFanService";
import { IFanTeamService } from "../../services/interfaces/IFanTeamService";
import { ITeamService } from "../../services/interfaces/ITeamService";
import { IUserService } from "../../services/interfaces/IUserService";
import { serviceContainer } from "../../services/serviceContainer";
import authService from "../../services/authService";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";
import ConfirmModal from "../../components/common/ConfirmModal";
import FanTeamsTable from "./FanTeamsTable";
import FanTeamFormModal from "./FanTeamFormModal";

export interface FanTeamsPageProps {
  fanService?: IFanService;
  fanTeamService?: IFanTeamService;
  teamService?: ITeamService;
  userService?: IUserService;
}

type ActiveTab = "BY_FAN" | "BY_TEAM";

export default function FanTeamsPage({
  fanService = serviceContainer.fanService,
  fanTeamService = serviceContainer.fanTeamService,
  teamService = serviceContainer.teamService,
  userService = serviceContainer.userService,
}: FanTeamsPageProps) {
  const canViewByTeam = authService.hasPermission("GET", "/teams/{teamId}/fans");
  const currentUserId = authService.getUserId();
  const currentUserName = authService.getUserName();

  const [activeTab, setActiveTab] = useState<ActiveTab>("BY_FAN");

  const [fans, setFans] = useState<Fan[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoaded, setUsersLoaded] = useState<boolean>(false);
  const [loadingCatalogs, setLoadingCatalogs] = useState<boolean>(true);

  const [selectedFanId, setSelectedFanId] = useState<number | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);

  const [items, setItems] = useState<FanTeam[] | null>(null);
  const [loadingItems, setLoadingItems] = useState<boolean>(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [itemToUnfollow, setItemToUnfollow] = useState<FanTeam | null>(null);
  const [unfollowing, setUnfollowing] = useState<boolean>(false);

  const fansById = useMemo(() => {
    const map = new Map<number, Fan>();
    fans.forEach((f) => map.set(f.id, f));
    return map;
  }, [fans]);

  const teamsById = useMemo(() => {
    const map = new Map<number, Team>();
    teams.forEach((t) => map.set(t.id, t));
    return map;
  }, [teams]);

  const usersById = useMemo(() => {
    const map = new Map<number, User>();
    users.forEach((u) => map.set(Number(u.id), u));
    if (currentUserId && !map.has(Number(currentUserId))) {
      map.set(
        Number(currentUserId),
        new User({
          id: Number(currentUserId),
          name: currentUserName,
          email: authService.getUserEmail(),
          active: true,
        }),
      );
    }
    return map;
  }, [users, currentUserId, currentUserName]);

  const getFanLabel = useCallback(
    (fan?: Fan | null, fallbackFanId?: number): string => {
      if (!fan) {
        return fallbackFanId ? `Aficionado #${fallbackFanId}` : "Aficionado";
      }
      const user = usersById.get(Number(fan.userId));
      if (user?.name) return user.name;
      if (usersLoaded) return `Cuenta eliminada (ID #${fan.userId})`;
      return `Usuario #${fan.userId}`;
    },
    [usersById, usersLoaded],
  );

  const selectedFan = useMemo(
    () => (selectedFanId ? fansById.get(selectedFanId) ?? null : null),
    [selectedFanId, fansById],
  );

  const followedTeamIds = useMemo(() => {
    const set = new Set<number>();
    if (activeTab === "BY_FAN") {
      (items ?? []).forEach((item) => set.add(item.teamId));
    }
    return set;
  }, [items, activeTab]);

  const loadCatalogs = useCallback(async () => {
    setLoadingCatalogs(true);
    setError(null);
    try {
      const [allTeams, allFans, selectorUsers] = await Promise.all([
        teamService.getAll(),
        fanService.getAll().catch(() => [] as Fan[]),
        userService.getUsersForSelector().catch(() => null),
      ]);

      setTeams(allTeams);
      setFans(allFans);
      if (selectorUsers) {
        setUsers(selectorUsers);
        setUsersLoaded(true);
      }

      if (allTeams.length > 0) {
        setSelectedTeamId((prev) =>
          prev && allTeams.some((t) => t.id === prev) ? prev : allTeams[0].id,
        );
      }

      const ownFan = currentUserId
        ? allFans.find((f) => Number(f.userId) === Number(currentUserId))
        : undefined;

      if (!canViewByTeam) {
        setSelectedFanId(ownFan ? ownFan.id : null);
      } else if (allFans.length > 0) {
        setSelectedFanId((prev) => {
          if (prev && allFans.some((f) => f.id === prev)) return prev;
          return ownFan ? ownFan.id : allFans[0].id;
        });
      }
    } catch (err: any) {
      setError(
        err?.message || "No fue posible cargar los equipos y aficionados.",
      );
    } finally {
      setLoadingCatalogs(false);
    }
  }, [teamService, fanService, userService, currentUserId, canViewByTeam]);

  const loadFollows = useCallback(async () => {
    if (activeTab === "BY_FAN") {
      if (!selectedFanId) {
        setItems([]);
        return;
      }
      setLoadingItems(true);
      setError(null);
      try {
        const data = await fanTeamService.getTeamsByFan(selectedFanId);
        setItems(data);
      } catch (err: any) {
        setItems(null);
        setError(
          err?.message ||
            "No fue posible obtener los equipos seguidos por el aficionado.",
        );
      } finally {
        setLoadingItems(false);
      }
    } else {
      if (!selectedTeamId) {
        setItems([]);
        return;
      }
      setLoadingItems(true);
      setError(null);
      try {
        const data = await fanTeamService.getFansByTeam(selectedTeamId);
        setItems(data);
      } catch (err: any) {
        setItems(null);
        setError(
          err?.message ||
            "No fue posible obtener los aficionados que siguen este equipo.",
        );
      } finally {
        setLoadingItems(false);
      }
    }
  }, [activeTab, selectedFanId, selectedTeamId, fanTeamService]);

  useEffect(() => {
    loadCatalogs();
  }, [loadCatalogs]);

  useEffect(() => {
    if (!loadingCatalogs) {
      loadFollows();
    }
  }, [loadingCatalogs, loadFollows]);

  const handleFollowTeam = async (teamId: number) => {
    if (!selectedFanId) return;
    setSubmitting(true);
    try {
      await fanTeamService.followTeam(selectedFanId, teamId);
      const teamName = teamsById.get(teamId)?.name || `Equipo #${teamId}`;
      setSuccess(`Ahora sigues al equipo "${teamName}".`);
      setModalVisible(false);
      await loadFollows();
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmUnfollow = async () => {
    if (!itemToUnfollow) return;
    setUnfollowing(true);
    setError(null);
    setSuccess(null);
    try {
      const teamName =
        itemToUnfollow.team?.name ||
        teamsById.get(itemToUnfollow.teamId)?.name ||
        `Equipo #${itemToUnfollow.teamId}`;

      await fanTeamService.unfollowTeam(
        itemToUnfollow.fanId,
        itemToUnfollow.teamId,
      );
      setItemToUnfollow(null);
      setSuccess(
        `Se retiró el seguimiento al equipo "${teamName}". El aficionado y el equipo permanecen intactos.`,
      );
      await loadFollows();
    } catch (err: any) {
      setItemToUnfollow(null);
      setError(
        err?.message || "No fue posible retirar el equipo de interés.",
      );
    } finally {
      setUnfollowing(false);
    }
  };

  if (loadingCatalogs) {
    return (
      <div className="container-fluid mt-3">
        <Loader text="Cargando equipos de interés..." />
      </div>
    );
  }

  const isSelectedFanInactive = selectedFan?.active === false;
  const canFollow =
    activeTab === "BY_FAN" && Boolean(selectedFanId) && !isSelectedFanInactive;

  return (
    <div className="container-fluid mt-3 pb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="mb-0 fw-bold">
            {canViewByTeam ? "Equipos de Interés" : "Mis Equipos de Interés"}
          </h2>
        </div>
        <button
          type="button"
          className="btn btn-outline-secondary d-inline-flex align-items-center gap-1"
          onClick={loadFollows}
        >
          <CIcon icon={cilReload} size="sm" />
          <span>Actualizar</span>
        </button>
      </div>

      {error ? (
        <Alert type="danger" message={error} onClose={() => setError(null)} />
      ) : null}
      {success ? (
        <Alert
          type="success"
          message={success}
          onClose={() => setSuccess(null)}
        />
      ) : null}

      {canViewByTeam ? (
        <ul className="nav nav-tabs mb-3">
          <li className="nav-item">
            <button
              type="button"
              className={`nav-link ${
                activeTab === "BY_FAN" ? "active fw-semibold" : ""
              }`}
              onClick={() => {
                setActiveTab("BY_FAN");
                setError(null);
                setSuccess(null);
              }}
            >
              Por Aficionado
            </button>
          </li>
          <li className="nav-item">
            <button
              type="button"
              className={`nav-link ${
                activeTab === "BY_TEAM" ? "active fw-semibold" : ""
              }`}
              onClick={() => {
                setActiveTab("BY_TEAM");
                setError(null);
                setSuccess(null);
              }}
            >
              Por Equipo
            </button>
          </li>
        </ul>
      ) : null}

      <div className="card shadow-sm mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            {activeTab === "BY_FAN" ? (
              canViewByTeam ? (
                <div className="col-md-7">
                  <label
                    htmlFor="fan-teams-fan-select"
                    className="form-label fw-semibold"
                  >
                    Seleccionar aficionado
                  </label>
                  <select
                    id="fan-teams-fan-select"
                    className="form-select"
                    value={selectedFanId ?? ""}
                    onChange={(e) => {
                      setSuccess(null);
                      setSelectedFanId(
                        e.target.value ? Number(e.target.value) : null,
                      );
                    }}
                    disabled={fans.length === 0}
                  >
                    {fans.length === 0 ? (
                      <option value="">No hay aficionados registrados</option>
                    ) : null}
                    {fans.map((fan) => (
                      <option key={fan.id} value={fan.id}>
                        {getFanLabel(fan, fan.id)}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="col-md-7">
                  <div className="text-body-secondary small">Aficionado</div>
                  <div className="fw-semibold fs-6">
                    {getFanLabel(selectedFan, selectedFanId ?? undefined)}
                  </div>
                </div>
              )
            ) : (
              <div className="col-md-7">
                <label
                  htmlFor="fan-teams-team-select"
                  className="form-label fw-semibold"
                >
                  Seleccionar equipo
                </label>
                <select
                  id="fan-teams-team-select"
                  className="form-select"
                  value={selectedTeamId ?? ""}
                  onChange={(e) => {
                    setSuccess(null);
                    setSelectedTeamId(
                      e.target.value ? Number(e.target.value) : null,
                    );
                  }}
                  disabled={teams.length === 0}
                >
                  {teams.length === 0 ? (
                    <option value="">No hay equipos registrados</option>
                  ) : null}
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="col-md-5 d-flex justify-content-md-end align-items-center gap-2">
              {activeTab === "BY_FAN" && isSelectedFanInactive ? (
                <CBadge color="secondary" shape="rounded-pill">
                  Aficionado inactivo
                </CBadge>
              ) : null}
              {activeTab === "BY_FAN" ? (
                <button
                  type="button"
                  className="btn btn-sports-primary d-inline-flex align-items-center gap-1"
                  disabled={!canFollow}
                  onClick={() => {
                    setSuccess(null);
                    setModalVisible(true);
                  }}
                >
                  <CIcon icon={cilPlus} size="sm" />
                  <span>Seguir equipo</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {activeTab === "BY_FAN" && !selectedFanId ? (
        <Alert
          type="warning"
          message={
            canViewByTeam
              ? "No hay aficionados registrados en ms_sports. Asigna el rol Aficionado a un usuario para registrarlo."
              : "Tu cuenta aún no tiene un perfil de aficionado registrado en ms_sports."
          }
        />
      ) : activeTab === "BY_FAN" && isSelectedFanInactive ? (
        <Alert
          type="warning"
          message="Este aficionado está inactivo y no puede seguir nuevos equipos."
        />
      ) : null}

      <div className="card shadow-sm">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span className="fw-semibold">
            {activeTab === "BY_FAN"
              ? "Equipos seguidos"
              : "Aficionados seguidores del equipo"}
          </span>
          <span className="badge rounded-pill badge-sports">
            {items ? items.length : 0}
          </span>
        </div>
        <div className="card-body">
          <FanTeamsTable
            mode={activeTab}
            items={items}
            fansById={fansById}
            teamsById={teamsById}
            usersById={usersById}
            usersLoaded={usersLoaded}
            isLoading={loadingItems}
            errorMessage={error || undefined}
            onUnfollow={(item) => setItemToUnfollow(item)}
          />
        </div>
      </div>

      <FanTeamFormModal
        visible={modalVisible}
        fanLabel={getFanLabel(selectedFan, selectedFanId ?? undefined)}
        teams={teams}
        followedTeamIds={followedTeamIds}
        submitting={submitting}
        onClose={() => setModalVisible(false)}
        onSubmit={handleFollowTeam}
      />

      <ConfirmModal
        visible={Boolean(itemToUnfollow)}
        title="Dejar de seguir equipo"
        message={
          itemToUnfollow ? (
            <p className="mb-0">
              ¿Deseas retirar el seguimiento al equipo{" "}
              <strong>
                {itemToUnfollow.team?.name ||
                  teamsById.get(itemToUnfollow.teamId)?.name ||
                  `Equipo #${itemToUnfollow.teamId}`}
              </strong>
              ? El aficionado y el equipo permanecerán registrados en el sistema.
            </p>
          ) : null
        }
        confirmLabel="Dejar de seguir"
        isLoading={unfollowing}
        onConfirm={handleConfirmUnfollow}
        onCancel={() => {
          if (!unfollowing) setItemToUnfollow(null);
        }}
      />
    </div>
  );
}
