// My organizations' page (plan 6, Step 2): each organization I belong to,
// with my role, its member count and its description, 20 a page, newest first
// (WORG.D1.OM.J1.A1); its name leads to its own page. A button creates one,
// its fields checked before sending (WORG.D1.US.J1.A1). The page is handed
// what it can do (OrganizationsRoute), so it knows nothing of the API.
import { useIntl } from '@shared/i18n';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Form, Input, Modal, Table } from 'antd';
import type { SorterResult } from 'antd/es/table/interface';
import { useState } from 'react';
import { Link } from 'react-router';
import type { Organization, OrganizationSort } from '../domain/Organization';
import type { MineRequest } from '../use-cases/myOrganizations';
import type { MinePage } from '../use-cases/OrganizationsGateway';
import { Refused } from '../use-cases/Refused';

type Props = {
  loadPage: (request: MineRequest) => Promise<MinePage>;
  create: (form: { name: string; description: string }) => Promise<string>;
};

type NewOrganization = { name: string; description: string };

export default function OrganizationsPage({ loadPage, create }: Props) {
  const intl = useIntl();
  const t = (id: string, values?: Record<string, number>) =>
    intl.formatMessage({ id }, values);
  const textOf = (message: string) =>
    intl.messages[message] ? t(message) : message;
  const queryClient = useQueryClient();
  const [request, setRequest] = useState<MineRequest>({ page: 1 });
  const [creating, setCreating] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [form] = Form.useForm<NewOrganization>();
  const { data, isFetching } = useQuery({
    queryKey: ['organizations', 'mine', request],
    queryFn: () => loadPage(request),
  });

  const submit = async (values: NewOrganization) => {
    setSending(true);
    setProblem(undefined);
    try {
      await create({
        name: values.name ?? '',
        description: values.description ?? '',
      });
      setCreating(false);
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      const fields = Object.entries(error.fields);
      form.setFields(
        fields.map(([name, message]) => ({
          name: name as keyof NewOrganization,
          errors: [textOf(message)],
        })),
      );
      if (fields.length === 0) setProblem(textOf(error.message));
    } finally {
      setSending(false);
    }
  };

  const sortable = (key: OrganizationSort) => ({
    key,
    sorter: true,
    sortOrder:
      request.sortBy === key
        ? request.order === 'desc'
          ? ('descend' as const)
          : ('ascend' as const)
        : null,
  });

  return (
    <Card
      title={t('organizations.title')}
      extra={
        <Button type="primary" onClick={() => setCreating(true)}>
          {t('organizations.create.open')}
        </Button>
      }
    >
      <Table<Organization>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.organizations ?? []}
        columns={[
          {
            title: t('organizations.name'),
            dataIndex: 'name',
            ...sortable('name'),
            render: (name: string, organization) => (
              <Link to={`/organizations/${organization.id}`}>{name}</Link>
            ),
          },
          {
            title: t('organizations.myRole'),
            dataIndex: 'role',
            render: (role: string) => t(`organizations.role.${role}`),
          },
          { title: t('organizations.memberCount'), dataIndex: 'memberCount' },
          { title: t('organizations.description'), dataIndex: 'description' },
          {
            title: t('organizations.createdAt'),
            dataIndex: 'createdAt',
            ...sortable('createdAt'),
            render: (value: string) =>
              intl.formatDate(value, { dateStyle: 'medium' }),
          },
        ]}
        pagination={{
          current: request.page,
          pageSize: 20,
          total: data?.total ?? 0,
          showTotal: (total) => t('organizations.total', { total }),
        }}
        onChange={(pagination, _filters, sorter) => {
          const sort = sorter as SorterResult<Organization>;
          setRequest({
            page: pagination.current,
            sortBy: sort.order
              ? (sort.columnKey as OrganizationSort)
              : undefined,
            order: sort.order === 'descend' ? 'desc' : 'asc',
          });
        }}
      />
      <Modal
        open={creating}
        title={t('organizations.create.title')}
        onCancel={() => setCreating(false)}
        destroyOnHidden
        footer={
          <Button
            type="primary"
            // The spinner waits 100 ms (antd's loading delay): a name refused
            // before sending turns `sending` on and off at once, and a spinner
            // flicked that fast never finished its closing animation, leaving
            // a hidden icon that renamed the button "loading Create".
            loading={sending && { delay: 100 }}
            onClick={() => form.submit()}
          >
            {t('organizations.create.submit')}
          </Button>
        }
      >
        {problem && (
          <Alert type="error" title={problem} style={{ marginBottom: 16 }} />
        )}
        <Form
          form={form}
          layout="vertical"
          onFinish={submit}
          preserve={false}
          // A refused field's message is set by hand above, and the fields
          // have no antd rules to check them again, so a message would stay
          // under a corrected value: changing a field clears its message.
          onValuesChange={(changed) =>
            form.setFields(
              Object.keys(changed).map((name) => ({
                name: name as keyof NewOrganization,
                errors: [],
              })),
            )
          }
        >
          <Form.Item
            name="name"
            label={t('organizations.name')}
            extra={t('organizations.name.rule')}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="description"
            label={t('organizations.description')}
            extra={t('organizations.description.length')}
          >
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
