import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Zap, FileText, CheckCircle, Upload, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useRef } from "react";

export default function ExtractionPage() {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const [result, setResult] = useState<any>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const extractMutation = trpc.extraction.extractTextFromFile.useMutation({
    onSuccess: (data) => {
      if (data.error) {
        toast.error(data.error);
      } else {
        setContent(data.text);
        toast.success("สกัดข้อความจากไฟล์สำเร็จ");
      }
    },
    onError: (error) => {
      toast.error("เกิดข้อผิดพลาดในการสกัดข้อความ: " + error.message);
    },
  });

  const analyzeMutation = trpc.extraction.analyzeDocument.useMutation({
    onSuccess: (data) => {
      setResult(data);
      toast.success("วิเคราะห์เอกสารสำเร็จ");
    },
    onError: (error) => {
      toast.error("เกิดข้อผิดพลาด: " + error.message);
    },
  });

  const handleAnalyze = () => {
    if (!content.trim()) {
      toast.error("กรุณากรอกเนื้อหาเอกสาร");
      return;
    }

    analyzeMutation.mutate({
      content,
      fileType: "text",
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ];
    if (!allowedTypes.includes(file.type)) {
      toast.error("รองรับเฉพาะไฟล์ PDF, DOCX และ Text เท่านั้น");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      // We need an upload endpoint. The framework usually has a way to upload.
      // Let's use a standard fetch to an upload route if it exists, or create one.
      // Based on storage.ts, we need to call storagePut on server.
      // But we can't call server functions directly from client.
      // Usually there's a /api/upload or similar.
      
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Upload failed");
      
      const { key } = await response.json();
      extractMutation.mutate({ storageKey: key });
    } catch (error: any) {
      toast.error("อัปโหลดไฟล์ล้มเหลว: " + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">AI วิเคราะห์เอกสาร</h1>
          <p className="text-muted-foreground">ใช้ AI เพื่อดึงข้อมูลสำคัญจากเอกสาร</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="lg">
              <Zap className="mr-2 h-4 w-4" />
              วิเคราะห์เอกสาร
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>วิเคราะห์เอกสารด้วย AI</DialogTitle>
              <DialogDescription>
                ใส่เนื้อหาเอกสารเพื่อให้ AI ดึงข้อมูลสำคัญ เช่น วันที่ เลขที่ ผู้รับ ผู้ส่ง และสาระสำคัญ
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">อัปโหลดไฟล์ (PDF, DOCX)</label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                  accept=".pdf,.docx,.txt"
                />
                <Button 
                  variant="outline" 
                  className="w-full border-dashed py-8"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading || extractMutation.isPending}
                >
                  {isUploading || extractMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="mr-2 h-4 w-4" />
                  )}
                  {isUploading ? "กำลังอัปโหลด..." : extractMutation.isPending ? "กำลังสกัดข้อความ..." : "คลิกเพื่อเลือกไฟล์หรือลากไฟล์มาวาง"}
                </Button>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">หรือวางข้อความ</span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">เนื้อหาเอกสาร</label>
                <Textarea
                  placeholder="วางเนื้อหาเอกสารที่นี่..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="min-h-64 mt-2"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setOpen(false)}>
                  ยกเลิก
                </Button>
                <Button onClick={handleAnalyze} disabled={analyzeMutation.isPending}>
                  {analyzeMutation.isPending ? "กำลังวิเคราะห์..." : "วิเคราะห์"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {result ? (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                ผลการวิเคราะห์
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {result.error ? (
                <div className="text-red-600">{result.error}</div>
              ) : (
                <>
                  {result.summary && (
                    <div>
                      <h3 className="font-semibold mb-2">สาระสำคัญ</h3>
                      <p className="text-sm text-muted-foreground">{result.summary}</p>
                    </div>
                  )}

                  {result.projects && result.projects.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2">โครงการ/กิจกรรม</h3>
                      <div className="flex flex-wrap gap-2">
                        {result.projects.map((p: string, i: number) => (
                          <span
                            key={i}
                            className="text-xs px-3 py-1 rounded-full bg-blue-100 text-blue-700"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.departments && result.departments.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2">หน่วยงาน</h3>
                      <div className="flex flex-wrap gap-2">
                        {result.departments.map((d: string, i: number) => (
                          <span
                            key={i}
                            className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700"
                          >
                            {d}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.dates && result.dates.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2">วันที่</h3>
                      <div className="flex flex-wrap gap-2">
                        {result.dates.map((d: string, i: number) => (
                          <span
                            key={i}
                            className="text-xs px-3 py-1 rounded-full bg-green-100 text-green-700"
                          >
                            {d}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.recipients && result.recipients.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2">ผู้รับ</h3>
                      <div className="space-y-1">
                        {result.recipients.map((r: string, i: number) => (
                          <p key={i} className="text-sm text-muted-foreground">
                            • {r}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.senders && result.senders.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2">ผู้ส่ง</h3>
                      <div className="space-y-1">
                        {result.senders.map((s: string, i: number) => (
                          <p key={i} className="text-sm text-muted-foreground">
                            • {s}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              <Button onClick={() => setResult(null)} variant="outline" className="w-full">
                วิเคราะห์เอกสารใหม่
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">ยังไม่มีการวิเคราะห์</p>
            <Button onClick={() => setOpen(true)}>
              <Zap className="mr-2 h-4 w-4" />
              เริ่มวิเคราะห์เอกสาร
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
