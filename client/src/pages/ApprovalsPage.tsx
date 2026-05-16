import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, XCircle, Clock } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function ApprovalsPage() {
  const { data: approvals, isLoading, refetch } = trpc.approvals.list.useQuery({});
  const approveMutation = trpc.approvals.approve.useMutation({
    onSuccess: () => {
      toast.success("อนุมัติสำเร็จ");
      refetch();
    },
  });
  const rejectMutation = trpc.approvals.reject.useMutation({
    onSuccess: () => {
      toast.success("ปฏิเสธสำเร็จ");
      refetch();
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">การอนุมัติเอกสาร</h1>
        <p className="text-muted-foreground">เอกสารที่รอการอนุมัติของคุณ</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-pulse text-muted-foreground">กำลังโหลด...</div>
        </div>
      ) : approvals && approvals.length > 0 ? (
        <div className="space-y-3">
          {approvals.map((approval: any) => (
            <Card key={approval.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold">เอกสารหมายเลข {approval.id}</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      สถานะ: {approval.status}
                    </p>
                  </div>
                  {approval.status === "pending" && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => approveMutation.mutate({ id: approval.id })}
                        disabled={approveMutation.isPending}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        อนุมัติ
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => rejectMutation.mutate({ id: approval.id, comment: "" })}
                        disabled={rejectMutation.isPending}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        ปฏิเสธ
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Clock className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">ไม่มีเอกสารรอการอนุมัติ</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
