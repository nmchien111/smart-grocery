import React, { useState } from "react";
import { Alert, Button, Drawer, Empty, List, Skeleton } from "antd";
import { NotificationComponent } from "@/shared/layout/Private/header/components/Notification";
import { useNotification } from "@/shared/hooks/useNotification";
import { formatDateDDMMYYYY } from "@/shared/utils/date.util";

export const NotificationDrawer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [size, setSize] = useState(20);
  const { notifications, pagination, loading } = useNotification({ page: 1, size });

  return (
    <Drawer title="Thông báo" open onClose={onClose} width="min(420px, 100vw)">
      {loading ? (
        <Skeleton active />
      ) : !notifications.length ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có thông báo nào" />
      ) : (
        <>
          <List
            dataSource={notifications}
            renderItem={(item) => (
              <List.Item>
                <div className="w-full">
                  <div className="flex justify-between gap-2">
                    <span className={item.isRead ? "" : "font-semibold"}>{item.title}</span>
                    <span className="whitespace-nowrap text-xs text-slate-400">
                      {formatDateDDMMYYYY(item.createdAt)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    <NotificationComponent item={item} />
                  </div>
                </div>
              </List.Item>
            )}
          />
          {notifications.length < (pagination?.totalRecords || 0) && (
            <Button type="link" block onClick={() => setSize((value) => value + 20)}>
              Xem thêm thông báo
            </Button>
          )}
        </>
      )}
    </Drawer>
  );
};
