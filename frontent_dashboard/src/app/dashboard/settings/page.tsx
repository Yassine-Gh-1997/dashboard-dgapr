"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Table,
  Input,
  Button,
  Space,
  Modal,
  Form,
  Select,
  message,
  Spin,
} from "antd";
import { motion } from "framer-motion";
import debounce from "lodash/debounce";

import {
  listSettings,
  createSetting,
  updateSetting,
  deleteSetting,
} from "@/lib/api/settings";
import { Setting, SettingType, ListSettingsParams } from "@/lib/api/types";

const { Option } = Select;
const typeOptions: SettingType[] = ["string", "int", "bool", "json"];

export default function SettingsPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSetting, setEditingSetting] = useState<Setting | null>(null);

  const [searchText, setSearchText] = useState("");
  const [filterType, setFilterType] = useState<SettingType | "">("");

  const [form] = Form.useForm();

  // === Fetch settings ===
  const fetchSettings = async (params?: ListSettingsParams) => {
    setLoading(true);
    try {
      const res = await listSettings({
        search: searchText || undefined,
        type: filterType || undefined,
        skip: (page - 1) * pageSize,
        limit: pageSize,
        sort_by: "id",
        sort_order: "asc",
        ...params,
      });

      setSettings("data" in res ? res.data : res);
      setTotal(
        "total" in res ? res.total : ("data" in res ? res.data.length : res.length)
      );
    } catch (err) {
      console.error(err);
      message.error("فشل في جلب الإعدادات");
    } finally {
      setLoading(false);
    }
  };

  // === Debounced fetch ===
  const debouncedFetch = useCallback(
    debounce(() => fetchSettings(), 500),
    [searchText, filterType, page, pageSize]
  );

  useEffect(() => {
    debouncedFetch();
    return debouncedFetch.cancel;
  }, [searchText, filterType, page, pageSize, debouncedFetch]);

  // === Modal functions ===
  const openModal = (setting?: Setting) => {
    if (setting) {
      setEditingSetting(setting);
      form.setFieldsValue(setting);
    } else {
      setEditingSetting(null);
      form.resetFields();
    }
    setModalOpen(true);
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (editingSetting) {
        await updateSetting(editingSetting.id, values);
        message.success("تم تحديث الإعداد بنجاح");
      } else {
        await createSetting(values);
        message.success("تم إنشاء الإعداد بنجاح");
      }
      setModalOpen(false);
      fetchSettings();
    } catch (err: any) {
      message.error(err?.message || "فشل في حفظ الإعداد");
    }
  };

  const handleDeleteClick = async (id: number) => {
    Modal.confirm({
      title: "هل أنت متأكد من الحذف؟",
      content: "لن تستطيع التراجع بعد الحذف.",
      okText: "نعم",
      cancelText: "إلغاء",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteSetting(id);
          message.success("تم الحذف بنجاح");
          fetchSettings();
        } catch {
          message.error("فشل في الحذف");
        }
      },
    });
  };

  // === Type colors ===
  const typeColors: Record<SettingType, string> = {
    string: "bg-gradient-to-r from-green-400 to-teal-300 text-black",
    int: "bg-gradient-to-r from-yellow-300 to-orange-400 text-black",
    bool: "bg-gradient-to-r from-red-400 to-pink-500 text-white",
    json: "bg-gradient-to-r from-blue-400 to-indigo-500 text-white",
  };

  // === Columns ===
  const columns = [
    { title: "Key", dataIndex: "key", key: "key" },
    { title: "Value", dataIndex: "value", key: "value" },
    {
      title: "Type",
      dataIndex: "type",
      key: "type",
      render: (type: SettingType) => (
        <motion.span
          whileHover={{ scale: 1.1 }}
          className={`px-3 py-1 rounded-full font-semibold ${typeColors[type]}`}
        >
          {type}
        </motion.span>
      ),
    },
    { title: "Description", dataIndex: "description", key: "description" },
    {
      title: "Actions",
      key: "actions",
      render: (_: any, record: Setting) => (
        <Space>
          <motion.div whileHover={{ scale: 1.1 }}>
            <Button
              type="link"
              className="hover:text-green-400 transition-colors duration-200"
              onClick={() => openModal(record)}
            >
              تعديل
            </Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.1 }}>
            <Button
              type="link"
              danger
              className="hover:text-red-500 transition-colors duration-200"
              onClick={() => handleDeleteClick(record.id)}
            >
              حذف
            </Button>
          </motion.div>
        </Space>
      ),
    },
  ];

  if (loading)
    return (
      <div className="text-white text-center py-10">
        <Spin size="large" />
      </div>
    );

  return (
    <div className="relative z-10 flex flex-col w-full h-full px-4 md:px-8 py-8 space-y-6">
      {/* ===== العنوان ===== */}
      <motion.h1
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-3xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-teal-300 text-center mb-4"
      >
        إدارة الإعدادات
      </motion.h1>

      {/* ===== البحث والفلاتر ===== */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="flex flex-wrap gap-2 md:gap-4 items-center mb-2"
      >
        <Input
          placeholder="بحث شامل"
          value={searchText}
          onChange={(e) => {
            setSearchText(e.target.value);
            setPage(1);
          }}
          style={{ width: 220 }}
        />
        <Select
          placeholder="تصفية بالنوع"
          value={filterType || undefined}
          onChange={(value) => {
            setFilterType(value);
            setPage(1);
          }}
          style={{ width: 140 }}
          allowClear
        >
          {typeOptions.map((t) => (
            <Option key={t} value={t}>
              {t}
            </Option>
          ))}
        </Select>
        <motion.div whileHover={{ scale: 1.05 }}>
          <Button
            onClick={() => {
              setSearchText("");
              setFilterType("");
              setPage(1);
            }}
          >
            مسح الفلاتر
          </Button>
        </motion.div>
      </motion.div>

      {/* ===== زر الإضافة ===== */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="flex justify-end items-center mb-2"
      >
        <motion.div whileHover={{ scale: 1.05 }}>
          <Button
            type="primary"
            onClick={() => openModal()}
            className="bg-green-500 hover:bg-green-600 transition-colors duration-200"
          >
            إضافة إعداد
          </Button>
        </motion.div>
      </motion.div>

      {/* ===== جدول الإعدادات (كامل العرض) ===== */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="flex-1 bg-gradient-to-tr from-gray-900/10 via-green-900/10 to-gray-800/10 backdrop-blur-md rounded-2xl shadow-2xl p-4 sm:p-6 border border-green-400/20 overflow-hidden"
      >
        <Table
          columns={columns}
          dataSource={settings}
          rowKey="id"
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
          bordered={false}
          rowClassName={() =>
            "transition-all duration-300 hover:scale-[1.01] hover:bg-gray-800/40"
          }
          scroll={{ x: "100%" }}
        />
      </motion.div>

      {/* ===== Modal ===== */}
      <Modal
        title={editingSetting ? "تعديل الإعداد" : "إضافة إعداد"}
        open={modalOpen}
        onOk={handleOk}
        onCancel={() => setModalOpen(false)}
        okText="حفظ"
        cancelText="إلغاء"
        centered
        modalRender={(modal) => (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.25 }}
            style={{
              background: "rgba(0,0,0,0.6)",
              borderRadius: 16,
              padding: 16,
            }}
          >
            {modal}
          </motion.div>
        )}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="Key"
            name="key"
            rules={[{ required: true, message: "أدخل المفتاح" }]}
          >
            <Input disabled={!!editingSetting} />
          </Form.Item>
          <Form.Item label="Value" name="value">
            <Input />
          </Form.Item>
          <Form.Item label="Type" name="type" initialValue="string">
            <Select>
              {typeOptions.map((t) => (
                <Option key={t} value={t}>
                  {t}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="Description" name="description">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
