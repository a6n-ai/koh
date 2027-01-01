import { AppShell } from "@astryxdesign/core/AppShell";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Heading } from "@astryxdesign/core/Heading";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layout, LayoutContent, LayoutHeader, LayoutPanel } from "@astryxdesign/core/Layout";
import { SelectableCard } from "@astryxdesign/core/SelectableCard";
import { Selector } from "@astryxdesign/core/Selector";
import { StackItem } from "@astryxdesign/core/Stack";
import { SideNav, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type CSSProperties } from "react";
import { ORIGIN } from "../lib/site";
import { isPhone } from "../lib/phone";
import { presets } from "../lib/presets";
import { ApiPanel } from "../components/api-panel";
import { Brand, CLOSE, Icon, REDO, UNDO } from "../components/brand";
import { PNG_SIZES, STYLE_IDS, checkPicks, draw, resolved, imagePath, isStyle, loadStyle, type Loaded, type Picks, type StyleId } from "../lib/avatar";
import { KINDS, exportVideo, type Kind } from "../lib/video";

export const Route = createFileRoute("/create")({
  validateSearch: (s: Record<string, unknown>) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, String(v)])) as Record<string, string>,
  loaderDeps: ({ search }) => search,
  // The picture is drawn here, so it arrives inside the first HTML.
  loader: async ({ deps }) => {
    const { style = "folk", face: _old, t: _frame, ...picks } = deps;
    const id = isStyle(style) ? style : "folk";
    const loaded = await loadStyle(id);
    const valid = Object.fromEntries(Object.entries({ seed: "koh", ...picks }).filter(([k, v]) => !checkPicks(loaded, { [k]: v })));
    return { phone: isPhone(), art: uri(draw(loaded, valid)), ground: resolvedGround(loaded, valid) };
  },
  // A shared link previews as the avatar it opens.
  head: ({ match }) => {
    const { style = "folk", face: _old, ...picks } = match.search;
    const image = isStyle(style) ? `${ORIGIN}${imagePath(style, picks, "png", 1024)}` : undefined;
    return { links: [{ rel: "canonical", href: `${ORIGIN}/create` }], meta: [{ title: "Editor: koh" }, { property: "og:title", content: "Editor: koh" }, ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }, { name: "twitter:card", content: "summary_large_image" }] : [])] };
  },
  component: Editor,
});

// The canvas behind the picture takes the avatar's own background colour.
const resolvedGround = (style: Loaded, picks: Picks) => draw(style, picks).match(/<rect width="\d+" height="\d+" fill="(#[0-9a-f]{6})"/)?.[1];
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
// Fixed, so the server and the browser draw the same row.
const SEEDS = ["Felix", "Aneka", "Milo", "Zara", "Ravi", "Nia"];
const LOOKS = "looks";
const COLOURS = "colours";
const API = "api";
const FORMATS = [{ value: "png", label: "PNG" }, { value: "svg", label: "SVG" }, ...Object.entries(KINDS).map(([value, k]) => ({ value, label: k.label }))];
// Video encoding above 1024 px is not offered.
const VIDEO_SIZES = [256, 512, 1024];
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
  const first = Route.useLoaderData();
  const phone = useMediaQuery("(max-width: 880px)", first.phone);
  // What a video export is doing, or why it failed.
  const [video, setVideo] = useState("");
  const [copied, setCopied] = useState(false);
  const [format, setFormat] = useState("png");
  const [wanted, setSize] = useState(1024);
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

  const save = async (kind: Kind, size: number) => {
    if (!style || video.endsWith("%")) return;
    try {
      setVideo("Making 0%");
      const file = await exportVideo(style, picks, kind, size, (done) => setVideo(`Making ${Math.floor(done * 100)}%`));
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

  const ground = (style ? resolvedGround(style, picks) : first.ground) ?? "transparent";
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
    <SideNav header={<Brand />} topContent={<StylePicker id={id} onPick={pickStyle} />}>
      <SideNavSection title="Avatar" isHeaderHidden>
        {nav(LOOKS, "Looks")}
        {(!style || colors.length > 0) && nav(COLOURS, "Colours")}
        {nav(API, "API")}
      </SideNavSection>
      {parts.length > 0 && <SideNavSection title="Parts">{parts.map((p) => nav(p.key, label(p.key)))}</SideNavSection>}
    </SideNav>
  );

  const options = (
    <VStack gap={4}>
      <HStack justify="between" align="center">
        <Heading level={2}>{tab === API ? "API" : label(tab)}</Heading>
        {part && picks[part.key] !== undefined && <Button label="Reset" size="sm" onClick={() => unset(part.key)} />}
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

  const sizes = format === "png" ? PNG_SIZES : VIDEO_SIZES;
  const size = sizes.includes(wanted) ? wanted : 1024;
  const get = () => {
    if (format === "svg") download(imagePath(id, picks), `${id}.svg`);
    else if (format === "png") download(imagePath(id, picks, "png", size), `${id}-${size}.png`);
    else save(format as Kind, size);
  };

  const exports = (
    <HStack gap={2} align="center" wrap="wrap" justify="center">
      <Selector label="Format" isLabelHidden options={FORMATS} value={format} onChange={(f) => f && setFormat(f)} width={170} />
      {/* SVG scales to any size. */}
      <Selector label="Size" isLabelHidden isDisabled={format === "svg"} options={sizes.map((n) => ({ value: String(n), label: `${n} px` }))} value={String(size)} onChange={(n) => n && setSize(Number(n))} width={110} />
      <Button label="Download" variant="primary" onClick={get} />
    </HStack>
  );
  const toolbar = (
    <VStack gap={2} width="100%">
      <HStack justify="between" align="center" gap={2} wrap="wrap" width="100%">
        <HStack gap={1} align="center">
          <IconButton label="Close editor" tooltip="Close" variant="ghost" href="/" icon={<Icon d={CLOSE} />} />
          <IconButton label="Undo" tooltip="Undo" variant="ghost" isDisabled={!hist.past.length} onClick={undo} icon={<Icon d={UNDO} />} />
          <IconButton label="Redo" tooltip="Redo" variant="ghost" isDisabled={!hist.future.length} onClick={redo} icon={<Icon d={REDO} />} />
          <Button label="Reset all" variant="ghost" isDisabled={!changed} onClick={() => commit(kept)} />
        </HStack>
        <HStack gap={2} align="center" wrap="wrap">
          <ToggleButton label="Animate" isPressed={!!picks.animate} onPressedChange={(on) => (on ? commit({ ...picks, animate: "1" }) : unset("animate"))} />
          <Button
            label={copied ? "Copied ✓" : "Copy link"}
            onClick={() => {
              navigator.clipboard.writeText(location.href);
              setCopied(true);
              setTimeout(() => setCopied(false), 1200);
            }}
          />
          {!phone && exports}
        </HStack>
      </HStack>
      {video && (
        <Text role="status" color="secondary">
          {video}
        </Text>
      )}
    </VStack>
  );
  const art = <Center className="stage">
      <img src={style ? uri(draw(style, picks)) : first.art} alt={`${label(id)} avatar`} width={512} height={512} />
    </Center>;
  const seeds = (
    <VStack gap={3} align="center" width="100%" maxWidth={440}>
      <HStack gap={2} align="end" width="100%">
        <StackItem size="fill">
          <TextInput label="Name or seed" value={picks.seed ?? ""} onChange={(v) => commit({ ...picks, seed: v.slice(0, 64) })} width="100%" />
        </StackItem>
        <Button label="Shuffle" tooltip="Same look, new person" onClick={() => commit({ ...picks, seed: randomSeed() })} />
      </HStack>
      <HStack gap={1} wrap="wrap" justify="center" minHeight={58}>
        {style &&
          SEEDS.map((seed) => (
            <ClickableCard key={seed} label={`Seed ${seed}`} padding={1} onClick={() => commit({ ...picks, seed })}>
              <img className="seed-art" src={thumb({ ...picks, seed })} alt="" title={seed} />
            </ClickableCard>
          ))}
      </HStack>
    </VStack>
  );

  return (
    <AppShell sideNav={sideNav} mobileNav={{ defaultIsMobile: first.phone }} contentPadding={4} height={phone ? "auto" : "fill"}>
      <VStack as="main" height="100%">
      <VisuallyHidden>
        <h1>Avatar editor</h1>
      </VisuallyHidden>
      {phone ? (
        <VStack gap={4} align="center">
          {toolbar}
          <div className="sticky-art">{art}</div>
          {seeds}
          {exports}
          <Selector
            label="Edit"
            options={[{ value: LOOKS, label: "Looks" }, ...(!style || colors.length ? [{ value: COLOURS, label: "Colours" }] : []), { value: API, label: "API" }, ...parts.map((p) => ({ value: p.key, label: label(p.key) }))]}
            value={tab}
            onChange={(t) => t && setTab(t)}
            width="100%"
          />
          <VStack width="100%">{options}</VStack>
        </VStack>
      ) : (
        <Layout
          header={<LayoutHeader hasDivider>{toolbar}</LayoutHeader>}
          content={
            <LayoutContent>
              <div className="editor-ground" style={{ "--ground": ground } as CSSProperties}>
                <VStack gap={4} align="center">
                  {art}
                  {seeds}
                </VStack>
              </div>
            </LayoutContent>
          }
          end={
            <LayoutPanel width={380} hasDivider label="Options">
              {options}
            </LayoutPanel>
          }
        />
      )}
      </VStack>
    </AppShell>
  );
}
