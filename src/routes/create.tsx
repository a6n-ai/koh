import { AppShell } from "@astryxdesign/core/AppShell";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Heading } from "@astryxdesign/core/Heading";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layout, LayoutContent, LayoutPanel } from "@astryxdesign/core/Layout";
import { SelectableCard } from "@astryxdesign/core/SelectableCard";
import { Selector } from "@astryxdesign/core/Selector";
import { SideNav, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ORIGIN } from "../lib/site";
import { presets } from "../lib/presets";
import { ApiPanel } from "../components/api-panel";
import { Brand, CLOSE, Icon, REDO, UNDO } from "../components/brand";
import { PNG_SIZES, STYLE_IDS, checkPicks, draw, resolved, imagePath, isStyle, loadStyle, type Loaded, type Picks, type StyleId } from "../lib/avatar";
import { KINDS, exportVideo, type Kind } from "../lib/video";

export const Route = createFileRoute("/create")({
  validateSearch: (s: Record<string, unknown>) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, String(v)])) as Record<string, string>,
  loaderDeps: ({ search }) => search,
  // A shared link previews as the avatar it opens.
  head: ({ match }) => {
    const { style = "folk", face: _old, ...picks } = match.search;
    const image = isStyle(style) ? `${ORIGIN}${imagePath(style, picks, "png", 1024)}` : undefined;
    return { meta: [{ title: "Editor - Personas by a6n" }, ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }, { name: "twitter:card", content: "summary_large_image" }] : [])] };
  },
  component: Editor,
});

const label = (k: string) => k.replace(/Color$/, " colour").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
// Data URIs keep each thumbnail's SVG ids apart.
const uri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
// folk thumbnails zoom to the part, so eyes and noses are big enough to tell apart.
// Zoomed to the part, so eyes and noses are big enough to tell apart. Folk draws on a 200 box.
const CROPS: Record<string, string> = { eyes: "50 52 70 70", eyebrows: "50 40 70 70", nose: "60 72 50 50", mouth: "54 82 64 64", glasses: "42 45 86 86", facialHair: "40 65 90 90" };
const crop = (svg: string, id: StyleId, key: string) => {
  const box = id === "folk" ? CROPS[key] : undefined;
  return box ? svg.replace(/viewBox="[^"]*"/, `viewBox="${box}"`) : svg;
};
const LOOKS = "looks";
const COLOURS = "colours";
const API = "api";
const randomSeed = () => Math.random().toString(36).slice(2, 10);

function StylePicker({ id, onPick }: { id: StyleId; onPick: (next: StyleId) => void }) {
  const [thumbs, setThumbs] = useState<Partial<Record<StyleId, string>>>({});
  // Only the open style is loaded until the list is reached for.
  const [all, setAll] = useState(false);
  useEffect(() => {
    for (const s of all ? STYLE_IDS : [id]) loadStyle(s).then((l) => setThumbs((t) => ({ ...t, [s]: uri(draw(l, { seed: "koh" })) })));
  }, [all, id]);
  const options = STYLE_IDS.map((s) => ({ value: s, label: label(s), icon: thumbs[s] ? <img className="style-thumb" src={thumbs[s]} alt="" /> : undefined }));
  return (
    <VStack onPointerEnter={() => setAll(true)} onFocus={() => setAll(true)}>
      <Selector label="Avatar style" isLabelHidden options={options} value={id} onChange={(s) => s && isStyle(s) && onPick(s)} />
    </VStack>
  );
}

const download = (href: string, name: string) => Object.assign(document.createElement("a"), { href, download: name }).click();

function Editor() {
  // A frame time freezes the picture, which an editor never wants.
  const { style: from, t: _frame, ...still } = Route.useSearch() as Picks;
  const [id, setId] = useState<StyleId>(from && isStyle(from) ? from : "folk");
  const [hist, setHist] = useState<{ past: Picks[]; now: Picks; future: Picks[] }>({ past: [], now: { seed: "koh", ...still }, future: [] });
  // Held with its id, so a style never draws another style's parts while the next one loads.
  const [loaded, setLoaded] = useState<{ id: StyleId; style: Loaded } | null>(null);
  const style = loaded?.id === id ? loaded.style : null;
  const [tab, setTab] = useState(LOOKS);
  const phone = useMediaQuery("(max-width: 880px)");
  // What a video export is doing, or why it failed.
  const [video, setVideo] = useState("");
  const [copied, setCopied] = useState(false);
  const picks = hist.now;
  const commit = (now: Picks) => setHist((h) => ({ past: [...h.past, h.now].slice(-50), now, future: [] }));
  const undo = () => setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future] } : h));
  const redo = () => setHist((h) => (h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h));

  useEffect(() => {
    let live = true;
    loadStyle(id).then((s) => {
      if (!live) return;
      // A shared link may carry parts this style does not have; drop them.
      setHist((h) => ({ ...h, now: Object.fromEntries(Object.entries(h.now).filter(([k, v]) => !checkPicks(s, { [k]: v }))) }));
      setLoaded({ id, style: s });
    });
    return () => {
      live = false;
    };
  }, [id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || (e.target instanceof HTMLInputElement && e.target.type === "text")) return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const query = new URLSearchParams(picks).toString();
  useEffect(() => {
    history.replaceState(null, "", `?style=${id}&${query}`);
  }, [id, query]);

  const save = async (kind: Kind) => {
    if (!style || video.endsWith("%")) return;
    try {
      setVideo("Making 0%");
      const file = await exportVideo(style, picks, kind, 1024, (done) => setVideo(`Making ${Math.floor(done * 100)}%`));
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: `${id}.${KINDS[kind].ext}` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      setVideo("");
    } catch (error) {
      setVideo(error instanceof Error ? error.message : "Export failed");
    }
  };
  const set = (k: string, v: string) => commit({ ...picks, [k]: v });
  // What a new look or a reset carries over.
  const kept: Picks = { seed: picks.seed ?? "koh", ...(picks.animate && { animate: picks.animate }) };
  const unset = (...keys: string[]) => commit(Object.fromEntries(Object.entries(picks).filter(([k]) => !keys.includes(k))));
  const pickStyle = (next: StyleId) => {
    if (next === id) return;
    setId(next);
    setTab(LOOKS);
    setHist({ past: [], now: kept, future: [] });
  };

  const parts = style?.parts ?? [];
  const colors = style?.colors.filter((c) => c.palette.length > 1) ?? [];
  const part = parts.find((p) => p.key === tab);
  const shown = style ? resolved(style, picks) : {};
  const changed = Object.keys(picks).some((k) => k !== "seed" && k !== "animate");
  const thumb = ({ animate: _still, ...next }: Picks, key = "") => uri(crop(draw(style!, next), id, key));
  const nav = (key: string, text: string) => (
    <SideNavItem key={key} label={text} isSelected={tab === key} onClick={() => setTab(key)} endContent={picks[key] === undefined ? undefined : <StatusDot variant="accent" label="Changed" />} />
  );

  const sideNav = (
    <SideNav header={<Brand href="/" label="a6n koh home" />} topContent={<StylePicker id={id} onPick={pickStyle} />}>
      <SideNavSection title="Avatar" isHeaderHidden>
        {nav(LOOKS, "Looks")}
        {nav(COLOURS, "Colours")}
        {nav(API, "API")}
      </SideNavSection>
      <SideNavSection title="Parts">{parts.map((p) => nav(p.key, label(p.key)))}</SideNavSection>
    </SideNav>
  );

  const options = (
    <VStack gap={4}>
      <HStack justify="between" align="center">
        <Heading level={2}>{tab === API ? "API" : label(tab)}</Heading>
        {part && picks[part.key] !== undefined && <Button label="Reset" size="sm" onClick={() => unset(part.key)} />}
        {!part && tab !== API && changed && <Button label="Reset all" size="sm" onClick={() => commit(kept)} />}
      </HStack>
      {!style && <Text color="secondary">Loading…</Text>}
      {style && tab === LOOKS && (
        <Grid columns={3} gap={2}>
          {presets(id, style).map((p) => (
            <ClickableCard key={p.name} label={p.name} padding={2} onClick={() => commit({ ...kept, ...p.picks })}>
              <VStack gap={1} align="center">
                <img className="tile-art" src={thumb({ seed: picks.seed ?? "koh", ...p.picks })} alt="" loading="lazy" />
                <Text type="supporting">{p.name}</Text>
              </VStack>
            </ClickableCard>
          ))}
        </Grid>
      )}
      {style && tab === API && <ApiPanel id={id} style={style} picks={picks} />}
      {style && tab === COLOURS &&
        colors.map((c) => {
          const value = picks[c.key] ? `#${picks[c.key]}` : undefined;
          const custom = value && !c.palette.includes(value);
          return (
            <VStack key={c.key} gap={2}>
              <Text type="label">{label(c.key.replace(/Color$/, ""))}</Text>
              <HStack gap={2} wrap="wrap">
                {/* Swatches show avatar colour data, which no design token covers. */}
                {c.palette.map((hex) => (
                  <button key={hex} title={hex} aria-label={`${label(c.key)} ${hex}`} aria-pressed={value === hex} className="bgdot" style={{ background: hex }} onClick={() => set(c.key, hex.slice(1))} />
                ))}
                <label className="bgdot custom" title="Any colour" data-on={custom || undefined} style={custom ? { background: value } : undefined}>
                  <input type="color" aria-label={`Any ${label(c.key)}`} value={value ?? c.palette[0]} onChange={(e) => set(c.key, e.target.value.slice(1))} />
                </label>
              </HStack>
            </VStack>
          );
        })}
      {style && part && (
        <Grid columns={3} gap={2}>
          {[...(part.optional ? ["none"] : []), ...part.variants.filter((v) => !(part.optional && v === "none"))].map((v) => (
            <SelectableCard key={v} label={`${part.key} ${v}`} padding={2} isSelected={shown[part.key] === v} onChange={() => set(part.key, v)}>
              {v === "none" ? (
                <Center className="tile-art">
                  <Text color="secondary">None</Text>
                </Center>
              ) : (
                <img className="tile-art" title={label(v)} src={thumb({ ...picks, ...(id === "folk" && part.key === "eyes" ? { glasses: "none" } : {}), [part.key]: v }, part.key)} alt="" loading="lazy" />
              )}
            </SelectableCard>
          ))}
        </Grid>
      )}
    </VStack>
  );

  const saveItems = [
    {
      type: "section" as const,
      title: "Still",
      items: [
        ...PNG_SIZES.map((n) => ({ label: `PNG ${n} px`, onClick: () => download(imagePath(id, picks, "png", n), `${id}-${n}.png`) })),
        { label: "SVG", onClick: () => download(imagePath(id, picks), `${id}.svg`) },
      ],
    },
    { type: "section" as const, title: "Animation, 1024 px", items: (Object.keys(KINDS) as Kind[]).map((kind) => ({ label: KINDS[kind].label, onClick: () => save(kind) })) },
  ];

  const toolbar = (
    <>
      <HStack justify="between" align="center" width="100%">
        <IconButton label="Close editor" tooltip="Close" variant="ghost" href="/" icon={<Icon d={CLOSE} />} />
        <DropdownMenu button={{ label: "Save", variant: "primary" }} items={saveItems} />
      </HStack>
      {video && (
        <Text role="status" color="secondary">
          {video}
        </Text>
      )}
    </>
  );
  const art = (
      <Center className="circle">{style && <img src={uri(draw(style, picks))} alt={`${label(id)} avatar`} />}</Center>
  );
  const controls = (
    <>
      <HStack gap={2}>
        <Button label="Shuffle" variant="primary" size="lg" tooltip="Same look, new person" onClick={() => commit({ ...picks, seed: randomSeed() })} />
        <Button
          label={copied ? "Copied ✓" : "Copy link"}
          size="lg"
          onClick={() => {
            navigator.clipboard.writeText(location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
        />
        <ToggleButton label="Animate" size="lg" isPressed={!!picks.animate} onPressedChange={(on) => (on ? commit({ ...picks, animate: "1" }) : unset("animate"))} />
      </HStack>
      <TextInput label="Name or seed" value={picks.seed ?? ""} onChange={(v) => commit({ ...picks, seed: v.slice(0, 64) })} />
      <HStack gap={1}>
        <IconButton label="Undo" tooltip="Undo" variant="ghost" isDisabled={!hist.past.length} onClick={undo} icon={<Icon d={UNDO} />} />
        <IconButton label="Redo" tooltip="Redo" variant="ghost" isDisabled={!hist.future.length} onClick={redo} icon={<Icon d={REDO} />} />
      </HStack>
    </>
  );

  return (
    <AppShell sideNav={sideNav} contentPadding={4} height={phone ? "auto" : "fill"}>
      {phone ? (
        <VStack gap={4} align="center">
          {toolbar}
          <div className="sticky-art">{art}</div>
          {controls}
          <Selector
            label="Edit"
            options={[{ value: LOOKS, label: "Looks" }, { value: COLOURS, label: "Colours" }, { value: API, label: "API" }, ...parts.map((p) => ({ value: p.key, label: label(p.key) }))]}
            value={tab}
            onChange={(t) => t && setTab(t)}
            width="100%"
          />
          <VStack width="100%">{options}</VStack>
        </VStack>
      ) : (
        <Layout
          start={
            <LayoutPanel width={380} hasDivider label="Options">
              {options}
            </LayoutPanel>
          }
          content={
            <LayoutContent>
              <VStack gap={4} align="center">
                {toolbar}
                {art}
                {controls}
              </VStack>
            </LayoutContent>
          }
        />
      )}
    </AppShell>
  );
}
