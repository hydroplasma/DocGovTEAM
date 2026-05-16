import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, CheckCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function NotificationsPage() {
  const { data: notifications, isLoading, refetch } = trpc.notifications.list.useQuery({});
  const markAsReadMutation = trpc.notifications.markAsRead.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">การแจ้งเตือน</h1>
        <p className="text-muted-foreground">การแจ้งเตือนของคุณ</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-pulse text-muted-foreground">กำลังโหลด...</div>
        </div>
      ) : notifications && notifications.length > 0 ? (
        <div className="space-y-3">
          {notifications.map((notif: any) => (
            <Card key={notif.id} className={notif.isRead ? "opacity-60" : ""}>
              <CardContent className="flex items-start justify-between p-4">
                <div className="flex items-start gap-3 flex-1">
                  <Bell className="h-5 w-5 text-blue-500 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="font-semibold">{notif.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{notif.message}</p>
                  </div>
                </div>
                {!notif.isRead && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => markAsReadMutation.mutate({ id: notif.id })}
                    disabled={markAsReadMutation.isPending}
                  >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    อ่านแล้ว
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Bell className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">ไม่มีการแจ้งเตือน</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
