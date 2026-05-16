import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, FileText, Eye, Download, Trash2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function DocumentsPage() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("letter");
  const [content, setContent] = useState("");
  const [subject, setSubject] = useState("");

  const { data: documents, isLoading, refetch } = trpc.documents.list.useQuery({});
  const createMutation = trpc.documents.create.useMutation({
    onSuccess: () => {
      toast.success("เอกสารสร้างสำเร็จ");
      setOpen(false);
      setTitle("");
      setContent("");
      setSubject("");
      refetch();
    },
    onError: (error) => {
      toast.error("เกิดข้อผิดพลาด: " + error.message);
    },
  });

  const handleCreate = () => {
    if (!title) {
      toast.error("กรุณากรอกชื่อเอกสาร");
      return;
    }

    createMutation.mutate({
      title,
      type: type as any,
      content,
      subject,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">เอกสารของฉัน</h1>
          <p className="text-muted-foreground">จัดการเอกสารราชการของคุณ</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="lg">
              <Plus className="mr-2 h-4 w-4" />
              สร้างเอกสารใหม่
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>สร้างเอกสารใหม่</DialogTitle>
              <DialogDescription>สร้างเอกสารราชการใหม่</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">ชื่อเอกสาร</Label>
                <Input
                  id="title"
                  placeholder="ชื่อเอกสาร"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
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
              <div>
                <Label htmlFor="subject">เรื่อง</Label>
                <Input
                  id="subject"
                  placeholder="เรื่องเอกสาร"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="content">เนื้อหา</Label>
                <Textarea
                  id="content"
                  placeholder="เนื้อหาเอกสาร"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="min-h-48"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setOpen(false)}>
                  ยกเลิก
                </Button>
                <Button onClick={handleCreate} disabled={createMutation.isPending}>
                  {createMutation.isPending ? "กำลังสร้าง..." : "สร้างเอกสาร"}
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
      ) : documents && documents.length > 0 ? (
        <div className="space-y-3">
          {documents.map((doc: any) => (
            <Card key={doc.id} className="hover:shadow-md transition-shadow">
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-500" />
                    <h3 className="font-semibold">{doc.title}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{doc.subject || doc.type}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
                    {doc.status}
                  </span>
                  <Button variant="ghost" size="sm">
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Trash2 className="h-4 w-4" />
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
            <p className="text-muted-foreground mb-4">ยังไม่มีเอกสาร</p>
            <Button onClick={() => setOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              สร้างเอกสารแรก
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
