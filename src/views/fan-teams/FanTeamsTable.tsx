import React from "react";
import { CBadge, CTooltip } from "@coreui/react";
import CIcon from "@coreui/icons-react";
import { cilTrash } from "@coreui/icons";
import { Fan, FanTeam } from "../../models/FanTeam";
import { Team } from "../../models/Team";
import { User } from "../../models/User";
import GenericTable, { TableColumn } from "../../components/common/GenericTable";

export interface FanTeamsTableProps {
  mode: "BY_FAN" | "BY_TEAM";
  items: FanTeam[] | null;
  fansById: Map<number, Fan>;
  teamsById: Map<number, Team>;
  usersById: Map<number, User>;
  usersLoaded: boolean;
  isLoading: boolean;
  errorMessage?: string;
  onUnfollow: (item: FanTeam) => void;
}

export default function FanTeamsTable({
  mode,
  items,
  fansById,
  teamsById,
  usersById,
  usersLoaded,
  isLoading,
  errorMessage = "No fue posible obtener los equipos de interés.",
  onUnfollow,
}: FanTeamsTableProps) {
  const columnsByFan: TableColumn<FanTeam>[] = [
    {
      header: "Equipo",
      render: (item) => {
        const team = item.team ?? teamsById.get(item.teamId);
        return (
          <div className="d-flex align-items-center gap-2">
            {team?.logo ? (
              <img
                src={team.logo}
                alt={team.name}
                className="rounded-circle border flex-shrink-0"
                style={{ width: "32px", height: "32px", objectFit: "cover" }}
              />
            ) : null}
            <span className="fw-semibold">
              {team?.name || `Equipo #${item.teamId}`}
            </span>
          </div>
        );
      },
    },
    {
      header: "Ciudad",
      render: (item) => {
        const team = item.team ?? teamsById.get(item.teamId);
        return <span>{team?.city || "—"}</span>;
      },
    },
    {
      header: "Estado del equipo",
      render: (item) => {
        const team = item.team ?? teamsById.get(item.teamId);
        const isActive = team ? team.active !== false : true;
        return (
          <CBadge
            color={isActive ? "success" : "secondary"}
            shape="rounded-pill"
          >
            {isActive ? "Activo" : "Inactivo"}
          </CBadge>
        );
      },
    },
    {
      header: "Acciones",
      render: (item) => (
        <CTooltip content="Dejar de seguir este equipo">
          <button
            type="button"
            className="btn btn-sm btn-danger text-white btn-icon-action shadow-sm"
            aria-label="Dejar de seguir equipo"
            onClick={() => onUnfollow(item)}
          >
            <CIcon icon={cilTrash} size="sm" />
          </button>
        </CTooltip>
      ),
    },
  ];

  const columnsByTeam: TableColumn<FanTeam>[] = [
    {
      header: "Aficionado",
      render: (item) => {
        const fan = item.fan ?? fansById.get(item.fanId);
        const userId = fan?.userId;
        const user =
          userId !== undefined ? usersById.get(Number(userId)) : undefined;

        if (user) {
          return (
            <div>
              <div className="d-flex flex-wrap align-items-center gap-1">
                <span className="fw-semibold">
                  {user.name || `Usuario #${userId}`}
                </span>
                {user.active === false ? (
                  <CBadge color="secondary" shape="rounded-pill">
                    Cuenta inactiva
                  </CBadge>
                ) : null}
              </div>
              {user.email ? (
                <div className="text-body-secondary small">{user.email}</div>
              ) : null}
            </div>
          );
        }

        if (usersLoaded && userId !== undefined) {
          return (
            <CBadge color="danger" shape="rounded-pill">
              Cuenta eliminada (ID #{userId})
            </CBadge>
          );
        }

        return (
          <span className="fw-semibold">
            {userId !== undefined
              ? `Usuario #${userId}`
              : `Aficionado #${item.fanId}`}
          </span>
        );
      },
    },
    {
      header: "Estado del aficionado",
      render: (item) => {
        const fan = item.fan ?? fansById.get(item.fanId);
        const isActive = fan ? fan.active !== false : true;
        return (
          <CBadge
            color={isActive ? "success" : "secondary"}
            shape="rounded-pill"
          >
            {isActive ? "Activo" : "Inactivo"}
          </CBadge>
        );
      },
    },
    {
      header: "Acciones",
      render: (item) => (
        <CTooltip content="Retirar seguimiento">
          <button
            type="button"
            className="btn btn-sm btn-danger text-white btn-icon-action shadow-sm"
            aria-label="Retirar seguimiento"
            onClick={() => onUnfollow(item)}
          >
            <CIcon icon={cilTrash} size="sm" />
          </button>
        </CTooltip>
      ),
    },
  ];

  return (
    <GenericTable<FanTeam>
      data={items}
      columns={mode === "BY_FAN" ? columnsByFan : columnsByTeam}
      getKey={(item) => item.id}
      isLoading={isLoading}
      emptyMessage={
        mode === "BY_FAN"
          ? "Aún no sigue ningún equipo de interés."
          : "Este equipo aún no tiene aficionados siguiéndolo."
      }
      errorMessage={errorMessage}
    />
  );
}
