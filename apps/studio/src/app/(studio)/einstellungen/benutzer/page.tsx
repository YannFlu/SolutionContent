import { appDb } from "@solutioncontent/database";
import { listMembers } from "@solutioncontent/core";
import { Card } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { InviteForm, MemberRow } from "../Forms";

export default async function UsersPage() {
  const { ctx, can, ws } = await requireSession();
  const members = await listMembers(appDb(), ctx);
  const admin = can("users.manage");
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <table className="table">
        <thead>
          <tr>
            <th>Person</th>
            <th>Rollen</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) =>
            admin ? (
              <MemberRow key={m.membershipId} m={m} self={m.userId === ws.userId} />
            ) : (
              <tr key={m.membershipId}>
                <td>{m.name}</td>
                <td>{m.roles.join(", ")}</td>
                <td>{m.status}</td>
              </tr>
            ),
          )}
        </tbody>
      </table>
      {admin && (
        <Card title="Person einladen">
          <InviteForm />
        </Card>
      )}
    </div>
  );
}
