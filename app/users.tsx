import { useState } from "react";
import {
  UsersRound,
  UserPlus,
  Trash2,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { Account } from "../lib/api-client";
import ConfirmDelete from "./confirm-delete";
export default function Users({
  accounts,
  me,
  busy,
  submit,
}: {
  accounts: Account[];
  me: string;
  busy: boolean;
  submit: (body: Record<string, unknown>, message: string) => Promise<void>;
}) {
  const [target, setTarget] = useState<Account>();
  const [error, setError] = useState("");
  return (
    <div className="userAdmin">
      <div className="title">
        <h1>Kullanıcı yönetimi</h1>
      </div>
      <div className="userGrid">
        <form
          className="card form"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            setError("");
            const data = Object.fromEntries(new FormData(form));
            try {
              await submit(
                { action: "createUser", ...data },
                "Kullanıcı oluşturuldu.",
              );
              form.reset();
            } catch (err) {
              setError(
                err instanceof Error
                  ? err.message
                  : "Kullanıcı oluşturulamadı.",
              );
            }
          }}
        >
          <h2>
            <UserPlus />
            Yeni kullanıcı
          </h2>
          <label>
            Kullanıcı adı
            <input
              name="username"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              minLength={3}
              maxLength={48}
              required
              placeholder="Kullanıcı adı girin"
            />
          </label>
          <label>
            Yetki
            <select name="role" defaultValue="satis">
              <option value="satis">Satış</option>
              <option value="admin">Yönetici</option>
            </select>
          </label>
          <small>
            Yöneticiler maliyetleri görebilir, fiyatları ve kullanıcıları
            yönetebilir.
          </small>
          <label>
            Parola
            <input
              name="password"
              type="password"
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              required
              placeholder="En az 12 karakter"
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            <UserPlus />
            Kullanıcı oluştur
          </button>
        </form>
        <section className="card form">
          <h2>
            <UsersRound />
            Kullanıcılar <small>{accounts.length}</small>
          </h2>
          {accounts.map((a) => (
            <div className="accountRow" key={a.id}>
              <div className="accountIcon">
                {a.role === "admin" ? <ShieldCheck /> : <UserRound />}
              </div>
              <div>
                <strong>{a.username}</strong>
                <small>
                  {a.role === "admin" ? "Yönetici" : "Satış"}
                  {a.id === me ? " · Siz" : ""}
                </small>
              </div>
              {a.id !== "admin" && a.id !== me ? (
                <button
                  className="deleteLink"
                  disabled={busy}
                  aria-label={a.username + " kullanıcısını sil"}
                  onClick={() => setTarget(a)}
                >
                  <Trash2 />
                  Sil
                </button>
              ) : (
                a.id === "admin" && <small>Ana hesap</small>
              )}
            </div>
          ))}
        </section>
      </div>
      {target && (
        <ConfirmDelete
          name={target.username}
          detail="Kullanıcının tüm oturumları kapatılacak. Projeleri saklanacak ve aynı adla açılan yeni bir hesaba aktarılmayacak."
          close={() => setTarget(undefined)}
          remove={() =>
            submit(
              { action: "deleteUser", id: target.id },
              "Kullanıcı silindi.",
            )
          }
        />
      )}
    </div>
  );
}
