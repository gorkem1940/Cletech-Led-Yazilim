"use client";
import { useEffect, useRef, useState } from "react";
import {
  Moon,
  Sun,
  Box,
  House,
  FilePenLine,
  Files,
  ChevronDown,
  ArrowRight,
  ShieldCheck,
  LogOut,
  UsersRound,
  Tags,
  CheckCircle2,
  CircleAlert,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import ConfirmDelete from "./confirm-delete";
import Projects from "./projects";
const Users = dynamic(() => import("./users"));
const Products = dynamic(() => import("./products"));
const Wizard = dynamic(() => import("./wizard"));
const PriceEditor = dynamic(() => import("./prices"));
const Preview = dynamic(() => import("./preview"));

import type { PriceBook } from "../lib/price-list";

import { sendCommand, type State } from "../lib/api-client";
import { blank, millimetres, type Draft, type Saved } from "../lib/draft";
function Logo() {
  return (
    <img
      className="wordmark"
      src="/cletech.jpg"
      width="200"
      height="65"
      alt="Cletech"
    />
  );
}
type View =
  "home" | "projects" | "wizard" | "products" | "prices" | "preview" | "users";
const tabs = [
  ["home", "Ana sayfa", House],
  ["projects", "Projeler", Files],
  ["wizard", "Sihirbaz", FilePenLine],
  ["products", "Ürünler", Box],
  ["prices", "Fiyatlar", Tags],
] as const;
export default function Page() {
  const [state, set] = useState<State | null>(null),
    [login, signIn] = useState(false),
    [busy, loading] = useState(false);
  const [tab, show] = useState<View>("home"),
    [query, changeQuery] = useState(""),
    [focusSearch, focus] = useState(false),
    [from, returnTo] = useState<View>("projects"),
    [d, update] = useState<Draft>(blank),
    [id, identify] = useState<string>(),
    [step, go] = useState(0),
    [menu, toggle] = useState(false);
  const [pending, changed] = useState<PriceBook | null>(null);
  const [toast, notify] = useState(""),
    [error, warn] = useState("");
  const [dark, setDark] = useState(false);
  const [previewId, view] = useState<string>();
  const preview = state?.drafts.find((x) => x.id === previewId);
  function theme(active: boolean) {
    document.documentElement.dataset.theme = active ? "dark" : "light";
    setDark(active);
    try {
      localStorage.setItem("cletech-theme", active ? "dark" : "light");
    } catch {}
  }
  const themeName = dark ? "Açık moda geç" : "Karanlık moda geç";
  const themeButton = (
    <button
      type="button"
      className="themeButton"
      title={themeName}
      aria-label={themeName}
      onClick={() => theme(!dark)}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
  const init = useRef(false);
  const createId = useRef<string | undefined>(undefined);
  const [resumeId, suspend] = useState<string>();
  const [deleting, setDeleting] = useState<Saved>();
  const account = state?.account.id;
  useEffect(() => {
    if (!init.current) {
      init.current = true;
      try {
        if (localStorage.getItem("cletech-theme") === "dark") theme(true);
      } catch {}
      request({ action: "open" }).catch(() => {});
    }
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => notify(""), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  async function request(
    body: Record<string, unknown>,
  ): Promise<State | undefined> {
    loading(true);
    warn("");
    notify("");
    try {
      const reply = await sendCommand(body, account);
      if ("pdf" in reply) {
        const url = URL.createObjectURL(reply.pdf);
        const a = document.createElement("a");
        a.href = url;
        a.download = "Cletech-" + String(body.id).slice(0, 8) + ".pdf";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        return;
      }
      if ("login" in reply) {
        const keepProject = body.action !== "logout" && account && !clean;
        suspend(keepProject ? account : undefined);
        if (!keepProject) clearProject();
        changed(null);
        changeQuery("");
        view(undefined);
        focus(false);
        toggle(false);
        setDeleting(undefined);
        set(null);
        signIn(true);
        if (keepProject)
          warn(
            "Oturumunuz sona erdi. Projeye devam etmek için aynı hesapla giriş yapın.",
          );
        return;
      }
      const result = reply.state;
      if (resumeId) {
        if (result.account.id === resumeId) {
          show("wizard");
          notify("Projenize döndünüz. Değişiklikleri kaydetmeyi unutmayın.");
        } else clearProject();
        suspend(undefined);
      }
      set(result);
      signIn(false);
      return result;
    } catch (e) {
      warn(e instanceof Error ? e.message : "Bağlantı hatası.");
      throw e;
    } finally {
      loading(false);
    }
  }
  async function catalogSave(body: Record<string, unknown>, message: string) {
    try {
      const result = await request({
        ...body,
        revision: state?.book?.revision,
      });
      if (result) notify(message);
    } catch (error) {
      warn("");
      throw error;
    }
  }
  function navigate(t: View) {
    if (
      t !== "prices" &&
      pending &&
      !confirm(
        "Kaydedilmemiş fiyat değişiklikleri kaybolacak. Devam edilsin mi?",
      )
    )
      return;
    if (t !== "prices") changed(null);
    show(t);
    notify("");
    toggle(false);
    warn("");
    window.scrollTo(0, 0);
  }
  function clearProject() {
    createId.current = undefined;
    update(blank);
    identify(undefined);
    go(0);
    show("home");
  }
  function open(s?: Saved) {
    createId.current = undefined;
    update(s?.data ?? blank);
    identify(s?.id);
    go(
      s?.data.choice &&
        s.data.area &&
        s.data.project.trim() &&
        s.data.customer.trim() &&
        millimetres(s.data.width, s.data.unit) &&
        millimetres(s.data.height, s.data.unit)
        ? 4
        : 0,
    );
    navigate("wizard");
  }
  const saved = state?.drafts.find((x) => x.id === id);
  const clean = JSON.stringify(d) === JSON.stringify(saved?.data ?? blank);
  useEffect(() => {
    if (clean && !resumeId) return;
    const preventLoss = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", preventLoss);
    return () => window.removeEventListener("beforeunload", preventLoss);
  }, [clean, resumeId]);
  function permit() {
    return (
      clean ||
      confirm("Kaydedilmemiş değişiklikler kaybolacak. Devam edilsin mi?")
    );
  }
  async function save() {
    if (!d.project.trim() && !d.customer.trim())
      return warn("Projeyi kaydetmek için müşteri veya proje adı girin.");
    if (d.equipment.some((row) => row.quantity < 1))
      return warn("Her ekipman kalemi için en az 1 adet girin.");
    if (busy) return;
    if (!id) createId.current ??= crypto.randomUUID?.();
    const result = await request({
      action: "draft",
      id,
      data: d,
      createId: id ? undefined : createId.current,
      expectedUpdated: saved?.updated,
    });
    if (result) {
      identify(result.savedId);
      const stored = result.drafts.find((x) => x.id === result.savedId);
      if (stored) update((current) => (current === d ? stored.data : current));
      notify("Proje kaydedildi.");
    }
  }
  function download(s: Saved) {
    request({
      action: "pdf",
      id: s.id,
      updated: s.updated,
      revision: state?.book?.revision,
    }).catch(() => {});
  }
  function showPreview(s: Saved) {
    view(s.id);
    returnTo(tab);
    navigate("preview");
  }
  function list(search: boolean) {
    changeQuery("");
    focus(search);
    navigate("projects");
  }
  function create() {
    if (permit()) open();
  }
  const role = state?.admin ? "Yönetici" : "Satış";
  const alert = (error || toast) && (
    <div role="alert" className={"toast " + (error ? "error" : "")}>
      {error ? <CircleAlert /> : <CheckCircle2 />}
      {error || toast}
      <button
        aria-label="Kapat"
        onClick={() => {
          warn("");
          notify("");
        }}
      >
        <X />
      </button>
    </div>
  );
  if (!state)
    return (
      <div className="login">
        {alert}
        <div className="card form">
          <div className="loginBanner">
            {themeButton}
            <Logo />
            <p>LED Teklif Sistemi</p>
          </div>
          {login ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                request({
                  action: "login",
                  ...Object.fromEntries(new FormData(e.currentTarget)),
                }).catch(() => {});
              }}
            >
              <h2>Oturum aç</h2>
              <label>
                Kullanıcı adı
                <input
                  name="username"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Kullanıcı adınız"
                  required
                  maxLength={48}
                />
              </label>
              <label>
                Parola
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <button className="primary" disabled={busy}>
                Giriş yap <ArrowRight />
              </button>
            </form>
          ) : error ? (
            <button onClick={() => location.reload()}>Tekrar dene</button>
          ) : (
            <p>Teklif sistemi yükleniyor…</p>
          )}
        </div>
      </div>
    );
  return (
    <>
      <header>
        <div className="containerBox">
          <button
            className="brandHome"
            aria-label="Cletech ana sayfası"
            onClick={() => navigate("home")}
          >
            <Logo />
          </button>
          <nav aria-label="Ana menü">
            {tabs.map(([key, label, Icon]) => {
              if (key === "prices" && !state.admin) return null;
              const active =
                tab === key || (key === "projects" && tab === "preview");
              return (
                <button
                  key={key}
                  aria-current={active ? "page" : undefined}
                  className={active ? "active" : ""}
                  onClick={() =>
                    key === "projects" ? list(false) : navigate(key)
                  }
                >
                  <Icon />
                  {label}
                </button>
              );
            })}
          </nav>
          <div className="account">
            {themeButton}
            <div className="user">
              <button
                aria-label={state.account.username + " · " + role}
                aria-expanded={menu}
                onClick={() => toggle(!menu)}
              >
                <span className="avatar">
                  {state.account.username
                    .slice(0, 2)
                    .toLocaleUpperCase("tr-TR")}
                </span>
                <span className="profileName">
                  {state.account.username}
                  <small>{role}</small>
                </span>
                <ChevronDown />
              </button>
              {menu && (
                <>
                  <button
                    className="backdrop"
                    aria-label="Menüyü kapat"
                    onClick={() => toggle(false)}
                  />
                  <div className="menu card">
                    <p>
                      {state.account.username} · {role}
                    </p>
                    {state.admin && (
                      <button onClick={() => navigate("users")}>
                        <UsersRound />
                        Kullanıcı yönetimi
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (
                          permit() &&
                          (!pending ||
                            confirm(
                              "Kaydedilmemiş fiyat değişiklikleri kaybolacak. Çıkış yapılsın mı?",
                            ))
                        )
                          request({ action: "logout" }).catch(() => {});
                      }}
                    >
                      <LogOut />
                      Çıkış yap
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>
      <main className="containerBox">
        {alert}
        {tab === "users" && state.admin && state.users ? (
          <Users
            accounts={state.users}
            me={state.account.id}
            busy={busy}
            submit={async (body, message) => {
              try {
                if (await request(body)) notify(message);
              } catch (e) {
                warn("");
                throw e;
              }
            }}
          />
        ) : tab === "wizard" ? (
          <Wizard
            custom={state.custom}
            frames={state.frames}
            order={state.order}
            d={d}
            step={step}
            go={go}
            update={(p) => {
              warn("");
              update({ ...d, ...p });
            }}
            admin={state.admin}
            products={state.products}
            save={() => save().catch(() => {})}
            busy={busy}
            existing={!!id}
            saved={!!id && clean}
            preview={() => saved && showPreview(saved)}
            download={() => saved && download(saved)}
            prices={state.book?.values}
            openPrices={() => navigate("prices")}
            openProducts={() => navigate("products")}
          />
        ) : tab === "preview" && preview ? (
          <Preview
            saved={preview}
            remove={() => setDeleting(preview)}
            products={state.products}
            prices={state.book?.values}
            back={() => navigate(from)}
            backLabel={
              from === "home"
                ? "Ana sayfaya dön"
                : from === "wizard"
                  ? "Sihirbaza dön"
                  : "Projelere dön"
            }
            edit={() => {
              if (permit()) open(preview);
            }}
            download={() => download(preview)}
            busy={busy}
          />
        ) : tab === "prices" && state.book ? (
          <PriceEditor
            custom={state.custom}
            saveDevice={(data, price, edit) =>
              catalogSave(
                { action: "device", data, price, edit },
                data.kind === "controller"
                  ? "Kontrolcü kaydedildi."
                  : "Aksesuar kaydedildi.",
              )
            }
            frames={state.frames}
            saveFrame={(data) =>
              catalogSave({ action: "frame", data }, "Şase kaydedildi.")
            }
            book={state.book}
            busy={busy}
            onDirty={changed}
            save={async (book) => {
              try {
                const result = await request({
                  action: "prices",
                  data: book.values,
                  revision: book.revision,
                });
                if (result) {
                  changed(null);
                  notify("Birim fiyatlar kaydedildi.");
                }
              } catch {}
            }}
          />
        ) : tab === "products" ? (
          <Products
            savePanel={(data) =>
              catalogSave(
                { action: "panel", data },
                "Katalog fiyatı kaydedildi.",
              )
            }
            admin={state.admin}
            prices={state.book?.values}
            products={state.products}
            busy={busy}
            save={async (data, id) => {
              if (
                await request({
                  action: "product",
                  data,
                  id,
                  revision: state.book?.revision,
                })
              )
                notify("Ürün kaydedildi.");
            }}
          />
        ) : (
          <Projects
            key={tab}
            home={tab === "home"}
            projects={state.drafts}
            products={state.products}
            prices={state.book?.values}
            create={create}
            open={showPreview}
            list={list}
            query={query}
            change={changeQuery}
            focusSearch={focusSearch}
            resume={clean ? undefined : () => navigate("wizard")}
          />
        )}
      </main>
      {deleting && (
        <ConfirmDelete
          name={
            deleting.data.project || deleting.data.customer || "İsimsiz proje"
          }
          detail="Proje kalıcı olarak silinecek. Bu işlem geri alınamaz."
          close={() => setDeleting(undefined)}
          remove={async () => {
            try {
              const result = await request({
                action: "deleteProject",
                id: deleting.id,
                updated: deleting.updated,
              });
              if (!result) return;
              if (deleting.id === id) clearProject();
              view(undefined);
              navigate(from === "home" ? "home" : "projects");
              notify("Proje silindi.");
            } catch (e) {
              warn("");
              throw e;
            }
          }}
        />
      )}
      <footer className="containerBox">
        <span>Cletech LED Teklif Sistemi</span>
        <span>
          <ShieldCheck />
          Kurum içi kullanım
        </span>
      </footer>
    </>
  );
}
