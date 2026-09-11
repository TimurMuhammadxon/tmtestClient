import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { roadSignsApi, type AdminRoadSignCategoryDto, type AdminRoadSignDto } from "@/api/roadSigns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { toast } from "@/components/ui/use-toast";
import { Pencil, Trash2, Plus } from "lucide-react";

const LANGS = [
  { code: "uz-latn", label: "UZ (lotin)" },
  { code: "ru", label: "Русский" },
  { code: "uz-cyrl", label: "ЎЗ (кирилл)" },
];

function nameOf(translations: { language: string; name: string }[]) {
  return translations.find((t) => t.language === "uz-latn")?.name ?? translations[0]?.name ?? "—";
}

export function RoadSignsPage() {
  const qc = useQueryClient();
  const { data: categories, isLoading } = useQuery({ queryKey: ["road-signs-admin"], queryFn: roadSignsApi.adminList });
  const [signDialog, setSignDialog] = useState<{ sign: AdminRoadSignDto | null; categoryId: string } | null>(null);
  const [catDialog, setCatDialog] = useState<{ category: AdminRoadSignCategoryDto | null } | null>(null);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["road-signs-admin"] });
    qc.invalidateQueries({ queryKey: ["road-signs"] });
  };

  const delSign = useMutation({
    mutationFn: (id: string) => roadSignsApi.deleteSign(id),
    onSuccess: () => { refresh(); toast({ title: "O'chirildi" }); },
    onError: () => toast({ variant: "destructive", title: "Xatolik" }),
  });
  const delCat = useMutation({
    mutationFn: (id: string) => roadSignsApi.deleteCategory(id),
    onSuccess: () => { refresh(); toast({ title: "O'chirildi" }); },
    onError: (e: any) => toast({ variant: "destructive", title: e?.response?.data?.detail ?? "Kategoriyada belgilar bor" }),
  });

  if (isLoading) return <PageLoader />;
  const cats = categories ?? [];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-bold">Yo'l belgilari</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setCatDialog({ category: null })}><Plus className="h-4 w-4 mr-1.5" />Kategoriya</Button>
          <Button onClick={() => setSignDialog({ sign: null, categoryId: cats[0]?.id ?? "" })} disabled={cats.length === 0}><Plus className="h-4 w-4 mr-1.5" />Belgi</Button>
        </div>
      </div>

      {cats.map((c) => (
        <div key={c.id} className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">{nameOf(c.translations)}</h2>
            <span className="text-xs text-muted-foreground">({c.signs.length})</span>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setCatDialog({ category: c })}><Pencil className="h-3.5 w-3.5" /></Button>
            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => { if (confirm("Kategoriyani o'chirish?")) delCat.mutate(c.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {c.signs.map((s) => (
              <div key={s.id} className="rounded-xl border bg-card p-3 flex flex-col">
                <div className="aspect-square grid place-items-center mb-2">
                  {s.imageUrl ? <img src={`${s.imageUrl}?v=1`} alt="" className="max-h-full max-w-full object-contain" /> : <span className="text-2xl text-muted-foreground">—</span>}
                </div>
                <div className="text-[10px] text-muted-foreground font-bold">{s.code}{!s.isActive && " · yashirin"}</div>
                <div className="text-xs font-medium leading-tight line-clamp-2 flex-1">{nameOf(s.translations)}</div>
                <div className="flex gap-1 mt-2">
                  <Button size="sm" variant="outline" className="flex-1 h-7 text-xs" onClick={() => setSignDialog({ sign: s, categoryId: s.categoryId })}><Pencil className="h-3 w-3 mr-1" />Tahrir</Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => { if (confirm("Belgini o'chirish?")) delSign.mutate(s.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {signDialog && (
        <SignDialog
          sign={signDialog.sign}
          defaultCategoryId={signDialog.categoryId}
          categories={cats}
          onClose={() => setSignDialog(null)}
          onSaved={() => { setSignDialog(null); refresh(); }}
        />
      )}
      {catDialog && (
        <CategoryDialog
          category={catDialog.category}
          nextOrder={cats.length}
          onClose={() => setCatDialog(null)}
          onSaved={() => { setCatDialog(null); refresh(); }}
        />
      )}
    </div>
  );
}

function SignDialog({ sign, defaultCategoryId, categories, onClose, onSaved }: {
  sign: AdminRoadSignDto | null;
  defaultCategoryId: string;
  categories: AdminRoadSignCategoryDto[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [categoryId, setCategoryId] = useState(sign?.categoryId ?? defaultCategoryId);
  const [code, setCode] = useState(sign?.code ?? "");
  const [orderIndex, setOrderIndex] = useState(sign?.orderIndex ?? 0);
  const [isActive, setIsActive] = useState(sign?.isActive ?? true);
  const [names, setNames] = useState<Record<string, string>>(
    Object.fromEntries(LANGS.map((l) => [l.code, sign?.translations.find((t) => t.language === l.code)?.name ?? ""]))
  );
  const [descs, setDescs] = useState<Record<string, string>>(
    Object.fromEntries(LANGS.map((l) => [l.code, sign?.translations.find((t) => t.language === l.code)?.description ?? ""]))
  );
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const translations = LANGS
      .filter((l) => names[l.code]?.trim())
      .map((l) => ({ language: l.code, name: names[l.code].trim(), description: descs[l.code]?.trim() || null }));
    if (translations.length === 0) { toast({ variant: "destructive", title: "Kamida bitta nom kerak" }); return; }
    setSaving(true);
    try {
      let id = sign?.id;
      if (id) {
        await roadSignsApi.updateSign(id, categoryId, code.trim() || null, orderIndex, isActive, translations);
      } else {
        const res = await roadSignsApi.createSign(categoryId, code.trim() || null, orderIndex, translations);
        id = res.id;
      }
      if (file && id) await roadSignsApi.uploadImage(id, file);
      toast({ title: "Saqlandi" });
      onSaved();
    } catch (e: any) {
      toast({ variant: "destructive", title: e?.response?.data?.detail ?? "Xatolik" });
    } finally { setSaving(false); }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{sign ? "Belgini tahrirlash" : "Yangi belgi"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Kategoriya</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {categories.map((c) => <SelectItem key={c.id} value={c.id}>{nameOf(c.translations)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Kod</Label><Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="1.1" /></div>
            <div><Label>Tartib</Label><Input type="number" value={orderIndex} onChange={(e) => setOrderIndex(Number(e.target.value))} /></div>
          </div>
          <div className="flex items-center gap-2"><Switch checked={isActive} onCheckedChange={setIsActive} /><Label>Faol (ko'rinadi)</Label></div>
          {LANGS.map((l) => (
            <div key={l.code} className="space-y-1.5 border-t pt-3">
              <p className="text-xs font-semibold text-muted-foreground">{l.label}</p>
              <Input value={names[l.code]} onChange={(e) => setNames({ ...names, [l.code]: e.target.value })} placeholder="Nomi" />
              <Textarea value={descs[l.code]} onChange={(e) => setDescs({ ...descs, [l.code]: e.target.value })} placeholder="Izoh (ixtiyoriy)" rows={2} />
            </div>
          ))}
          <div className="border-t pt-3">
            <Label>Rasm</Label>
            <div className="flex items-center gap-3 mt-1">
              {(file || sign?.imageUrl) && (
                <img src={file ? URL.createObjectURL(file) : `${sign!.imageUrl}?v=1`} alt="" className="h-14 w-14 object-contain rounded border bg-muted" />
              )}
              <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Bekor</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Saqlanmoqda..." : "Saqlash"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CategoryDialog({ category, nextOrder, onClose, onSaved }: {
  category: AdminRoadSignCategoryDto | null;
  nextOrder: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [orderIndex, setOrderIndex] = useState(category?.orderIndex ?? nextOrder);
  const [names, setNames] = useState<Record<string, string>>(
    Object.fromEntries(LANGS.map((l) => [l.code, category?.translations.find((t) => t.language === l.code)?.name ?? ""]))
  );
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const translations = LANGS.filter((l) => names[l.code]?.trim()).map((l) => ({ language: l.code, name: names[l.code].trim() }));
    if (translations.length === 0) { toast({ variant: "destructive", title: "Kamida bitta nom kerak" }); return; }
    setSaving(true);
    try {
      if (category) await roadSignsApi.updateCategory(category.id, orderIndex, translations);
      else await roadSignsApi.createCategory(orderIndex, translations);
      toast({ title: "Saqlandi" });
      onSaved();
    } catch (e: any) {
      toast({ variant: "destructive", title: e?.response?.data?.detail ?? "Xatolik" });
    } finally { setSaving(false); }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{category ? "Kategoriyani tahrirlash" : "Yangi kategoriya"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Tartib</Label><Input type="number" value={orderIndex} onChange={(e) => setOrderIndex(Number(e.target.value))} /></div>
          {LANGS.map((l) => (
            <div key={l.code}>
              <Label>{l.label}</Label>
              <Input value={names[l.code]} onChange={(e) => setNames({ ...names, [l.code]: e.target.value })} placeholder="Nomi" />
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Bekor</Button>
          <Button onClick={save} disabled={saving}>{saving ? "..." : "Saqlash"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
