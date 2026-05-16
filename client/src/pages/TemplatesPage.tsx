import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, FileText, Edit, Trash2, Upload, Loader2, Zap } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useRef } from "react";

export default function TemplatesPage() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("letter");
  const [content, setContent] = useState("");
  const [description, setDescription] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: templates, isLoading, refetch } = trpc.templates.list.useQuery({});
  
  const analyzePlaceholdersMutation = trpc.templates.analyzePlaceholders.useMutation({
    onSuccess: (data) => {
      if (data.placeholders && data.placeholders.length > 0) {
        toast.success(`ตรวจพบ ${data.placeholders.length} placeholder`);
      }
    },
  });

  const extractMutation = trpc.extraction.extractTextFromFile.useMutation({
    onSuccess: (data) => {
      if (data.error) {
        toast.error(data.error);
      } else {
        setContent(data.text);
        toast.success("สกัดข้อความจากเทมเพลตสำเร็จ");
        analyzePlaceholdersMutation.mutate({ content: data.text });
      }
    },
  });

  const createMutation = trpc.templates.create.useMutation({
    onSuccess: () => {
      toast.success("เทมเพลตสร้างสำเร็จ");
      setOpen(false);
      setName("");
      setContent("");
      setDescription("");
      refetch();
    },
    onError: (error) => {
      toast.error("เกิดข้อผิดพลาด: " + error.message);
    },
  });

  const handleCreate = () => {
    if (!name || !content) {
      toast.error("กรุณากรอกชื่อและเนื้อหา");
      return;
    }

    createMutation.mutate({
      name,
      type: type as any,
      content,
      description,
      isStandard: false,
      placeholders: analyzePlaceholdersMutation.data?.placeholders || [],
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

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
          <h1 className="text-3xl font-bold">เทมเพลตเอกสาร</h1>
          <p className="text-muted-foreground">จัดการเทมเพลตเอกสารราชการไทย</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="lg">
              <Plus className="mr-2 h-4 w-4" />
              สร้างเทมเพลตใหม่
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>สร้างเทมเพลตใหม่</DialogTitle>
              <DialogDescription>สร้างเทมเพลตเอกสารใหม่สำหรับใช้งาน</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">ชื่อเทมเพลต</Label>
                  <Input
                    id="name"
                    placeholder="เช่น หนังสือราชการ"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="type">ประเภท</Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="letter">หนังสือราชการ</SelectItem>
                      <SelectItem value="memo">บันทึกข้อความ</SelectItem>
                      <SelectItem value="request">ใบขอ</SelectItem>
                      <SelectItem value="report">รายงาน</SelectItem>
                      <SelectItem value="evaluation">การประเมินผล</SelectItem>
                      <SelectItem value="other">อื่นๆ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="description">คำอธิบาย</Label>
                <Input
                  id="description"
                  placeholder="คำอธิบายเทมเพลต"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label>อัปโหลดไฟล์เทมเพลต (PDF, DOCX)</Label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                  accept=".pdf,.docx,.txt"
                />
                <Button 
                  variant="outline" 
                  className="w-full border-dashed"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading || extractMutation.isPending}
                >
                  {isUploading || extractMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="mr-2 h-4 w-4" />
                  )}
                  {isUploading ? "กำลังอัปโหลด..." : extractMutation.isPending ? "กำลังสกัดข้อความ..." : "คลิกเพื่ออัปโหลดไฟล์เทมเพลต"}
                </Button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label htmlFor="content">เนื้อหา</Label>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => analyzePlaceholdersMutation.mutate({ content })}
                    disabled={!content || analyzePlaceholdersMutation.isPending}
                  >
                    <Zap className="h-3 w-3 mr-1" />
                    วิเคราะห์ Placeholder
                  </Button>
                </div>
                <Textarea
                  id="content"
                  placeholder="เนื้อหาเทมเพลต (สามารถใช้ {{placeholder}} สำหรับตัวแปร)"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="min-h-48"
                />
              </div>

              {analyzePlaceholdersMutation.data?.placeholders && (
                <div className="space-y-2">
                  <Label>Placeholders ที่ตรวจพบ:</Label>
                  <div className="flex flex-wrap gap-2">
                    {analyzePlaceholdersMutation.data.placeholders.map((p: any, i: number) => (
                      <span key={i} className="text-xs px-2 py-1 bg-secondary rounded-md" title={p.description}>
                        {p.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setOpen(false)}>
                  ยกเลิก
                </Button>
                <Button onClick={handleCreate} disabled={createMutation.isPending}>
                  {createMutation.isPending ? "กำลังสร้าง..." : "สร้างเทมเพลต"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-pulse text-muted-foreground">กำลังโหลด...</div>
        </div>
      ) : templates && templates.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((template: any) => (
            <Card key={template.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      {template.name}
                    </CardTitle>
                    <CardDescription>{template.type}</CardDescription>
                  </div>
                  {template.isStandard && (
                    <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">
                      มาตรฐาน
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {template.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">{template.description}</p>
                )}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    <Edit className="h-4 w-4 mr-1" />
                    แก้ไข
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1">
                    <Trash2 className="h-4 w-4 mr-1" />
                    ลบ
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">ยังไม่มีเทมเพลต</p>
            <Button onClick={() => setOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              สร้างเทมเพลตแรก
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
