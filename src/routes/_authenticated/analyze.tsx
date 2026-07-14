import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { analyzeContent } from "@/lib/analyze.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Loader2,
  Sparkles,
  Type,
  Link as LinkIcon,
  Image as ImageIcon,
  FileText,
  Upload,
} from "lucide-react";
import type { AnalyzeInput } from "@/lib/analyze-types";

export const Route = createFileRoute("/_authenticated/analyze")({
  component: Analyze,
  head: () => ({ meta: [{ title: "Analyze — Verify" }] }),
});

const STEPS = [
  "Extracting content",
  "Identifying claims",
  "Searching trusted sources",
  "Comparing evidence",
  "Generating final assessment",
];

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

function friendlyAnalyzeError(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error || "Analysis failed");
  const code = raw.match(/\b[A-Z_]{3,}\b/)?.[0] || "";
  const messages: Record<string, string> = {
    INVALID_FILE: "The uploaded file could not be read. Please choose another file.",
    UNSUPPORTED_FILE: "Unsupported file. Upload PDF, TXT, DOC, DOCX, PNG, JPG, JPEG, or WEBP.",
    FILE_TOO_LARGE: "File too large. Upload a file under 20 MB.",
    IMAGE_OCR_FAILED:
      "Image OCR failed. We couldn't read enough text from the uploaded image. Try uploading a clearer image or paste the text directly.",
    PDF_EXTRACTION_FAILED:
      "Document extraction failed. The uploaded PDF could not be read. Try another PDF or paste the text directly.",
    TXT_EXTRACTION_FAILED:
      "Document extraction failed. The uploaded TXT file could not be read. Try another file or paste the text directly.",
    DOC_EXTRACTION_FAILED:
      "Document extraction failed. The uploaded DOC file could not be read. Try DOCX, PDF, or paste the text directly.",
    DOCX_EXTRACTION_FAILED:
      "Document extraction failed. The uploaded DOCX file could not be read. Try another file or paste the text directly.",
    URL_EXTRACTION_FAILED:
      "URL extraction failed. The webpage could not be read. Paste the article text directly for analysis.",
    EMPTY_CONTENT: "There is not enough readable text to analyze.",
    SEARCH_FAILED: "Evidence search failed. Please check internet access and try again.",
    NVIDIA_API_FAILED: "NVIDIA analysis failed. Please check the backend NVIDIA configuration.",
  };
  return messages[code] || raw.replace(/^[A-Z_]+:\s*/, "") || "Analysis failed";
}

function Analyze() {
  const navigate = useNavigate();
  const run = useServerFn(analyzeContent);
  const [busy, setBusy] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  // Text
  const [headline, setHeadline] = useState("");
  const [content, setContent] = useState("");
  const [srcName, setSrcName] = useState("");
  const [author, setAuthor] = useState("");
  const [lang, setLang] = useState("en");

  // URL
  const [url, setUrl] = useState("");

  // Files
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [documentFile, setDocumentFile] = useState<File | null>(null);

  async function fileToDataUrl(f: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = reject;
      r.readAsDataURL(f);
    });
  }

  async function submit(input: AnalyzeInput) {
    setBusy(true);
    setStepIdx(0);
    const interval = setInterval(() => setStepIdx((i) => Math.min(i + 1, STEPS.length - 2)), 1400);
    try {
      const { analysis_id } = await run({ data: input });
      clearInterval(interval);
      setStepIdx(STEPS.length - 1);
      toast.success("Analysis complete");
      navigate({ to: "/report/$id", params: { id: analysis_id } });
    } catch (err) {
      clearInterval(interval);
      toast.error(friendlyAnalyzeError(err));
      setBusy(false);
    }
  }

  async function submitText(e: React.FormEvent) {
    e.preventDefault();
    await submit({ input_type: "text", headline, content, source_name: srcName, language: lang });
  }
  async function submitUrl(e: React.FormEvent) {
    e.preventDefault();
    try {
      new URL(url);
    } catch {
      toast.error("Please enter a valid URL");
      return;
    }
    await submit({ input_type: "url", source_url: url, language: lang });
  }
  async function submitFile(
    e: React.FormEvent,
    inputType: "image" | "document",
    selectedFile: File | null,
  ) {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please choose a file");
      return;
    }
    if (selectedFile.size > MAX_UPLOAD_BYTES) {
      toast.error("File too large (max 20MB)");
      return;
    }
    const data = await fileToDataUrl(selectedFile);
    await submit({
      input_type: inputType,
      file_data_url: data,
      file_mime: selectedFile.type,
      file_name: selectedFile.name,
      language: lang,
    });
  }

  if (busy) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Card className="w-full max-w-md p-8 text-center shadow-glow">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <h2 className="mt-4 font-display text-xl font-semibold">Analyzing…</h2>
          <p className="mt-1 text-sm text-muted-foreground">This usually takes 10–30 seconds.</p>
          <ol className="mt-6 space-y-2 text-left text-sm">
            {STEPS.map((s, i) => (
              <li
                key={s}
                className={`flex items-center gap-2 ${i <= stepIdx ? "text-foreground" : "text-muted-foreground"}`}
              >
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full text-[10px] ${i < stepIdx ? "bg-success text-success-foreground" : i === stepIdx ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                >
                  {i < stepIdx ? "✓" : i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Analyze news</h1>
        <p className="text-muted-foreground">
          Choose an input type below. All analyses are private to your account.
        </p>
      </div>

      <Tabs defaultValue="text">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="text">
            <Type className="mr-2 h-4 w-4" />
            Text
          </TabsTrigger>
          <TabsTrigger value="url">
            <LinkIcon className="mr-2 h-4 w-4" />
            URL
          </TabsTrigger>
          <TabsTrigger value="image">
            <ImageIcon className="mr-2 h-4 w-4" />
            Image
          </TabsTrigger>
          <TabsTrigger value="document">
            <FileText className="mr-2 h-4 w-4" />
            Document
          </TabsTrigger>
        </TabsList>

        <TabsContent value="text">
          <Card className="p-6">
            <form onSubmit={submitText} className="space-y-4">
              <div>
                <Label htmlFor="hl">Headline</Label>
                <Input
                  id="hl"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Optional but recommended"
                />
              </div>
              <div>
                <Label htmlFor="ct">
                  Article / claim{" "}
                  <span className="text-muted-foreground">
                    ({content.length} chars · {content.trim().split(/\s+/).filter(Boolean).length}{" "}
                    words)
                  </span>
                </Label>
                <Textarea
                  id="ct"
                  required
                  minLength={20}
                  rows={10}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste the full article text or a specific claim to fact-check…"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label>Source</Label>
                  <Input
                    value={srcName}
                    onChange={(e) => setSrcName(e.target.value)}
                    placeholder="e.g. Reuters"
                  />
                </div>
                <div>
                  <Label>Author</Label>
                  <Input value={author} onChange={(e) => setAuthor(e.target.value)} />
                </div>
                <div>
                  <Label>Language</Label>
                  <select
                    value={lang}
                    onChange={(e) => setLang(e.target.value)}
                    className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                    <option value="te">Telugu</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <Button size="lg" type="submit">
                <Sparkles className="mr-2 h-4 w-4" />
                Analyze
              </Button>
            </form>
          </Card>
        </TabsContent>

        <TabsContent value="url">
          <Card className="p-6">
            <form onSubmit={submitUrl} className="space-y-4">
              <div>
                <Label htmlFor="url">Article, blog, or social URL</Label>
                <Input
                  id="url"
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com/article"
                />
              </div>
              <Button size="lg" type="submit">
                <Sparkles className="mr-2 h-4 w-4" />
                Analyze URL
              </Button>
            </form>
          </Card>
        </TabsContent>

        <TabsContent value="image">
          <Card className="p-6">
            <form onSubmit={(e) => submitFile(e, "image", imageFile)} className="space-y-4">
              <FileDrop
                accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                file={imageFile}
                setFile={setImageFile}
                icon={<ImageIcon className="h-6 w-6" />}
                help="PNG, JPG, JPEG, WEBP — up to 20MB"
              />
              <Button size="lg" type="submit" disabled={!imageFile}>
                <Sparkles className="mr-2 h-4 w-4" />
                Analyze image
              </Button>
            </form>
          </Card>
        </TabsContent>

        <TabsContent value="document">
          <Card className="p-6">
            <form onSubmit={(e) => submitFile(e, "document", documentFile)} className="space-y-4">
              <FileDrop
                accept=".pdf,.txt,.doc,.docx,application/pdf,text/plain,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                file={documentFile}
                setFile={setDocumentFile}
                icon={<FileText className="h-6 w-6" />}
                help="PDF, TXT, DOC, DOCX — up to 20MB"
              />
              <Button size="lg" type="submit" disabled={!documentFile}>
                <Sparkles className="mr-2 h-4 w-4" />
                Analyze document
              </Button>
            </form>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function FileDrop({
  accept,
  file,
  setFile,
  icon,
  help,
}: {
  accept: string;
  file: File | null;
  setFile: (f: File | null) => void;
  icon: React.ReactNode;
  help: string;
}) {
  return (
    <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center hover:bg-accent/50">
      <input
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      {file ? (
        <>
          <Upload className="h-6 w-6 text-primary" />
          <div className="font-medium">{file.name}</div>
          <div className="text-xs text-muted-foreground">
            {(file.size / 1024).toFixed(0)} KB · click to replace
          </div>
        </>
      ) : (
        <>
          {icon}
          <div className="font-medium">Choose a file</div>
          <div className="text-xs text-muted-foreground">{help}</div>
        </>
      )}
    </label>
  );
}
