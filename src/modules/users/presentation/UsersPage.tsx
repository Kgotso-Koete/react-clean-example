// The users page (plan 5): a table of every account, a page at a time, sorted
// by the column the person clicks (WADM.D1.US.J1.A1), with a button to create
// an account and, on each row, its actions (Step 3: edit, set password). Only
// pages that exist are offered (P5-AD7): antd's pagination counts them from
// the backend's total. The page is handed what it can do (UsersRoute), so it
// knows nothing of the API.
import { useIntl } from '@shared/i18n';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Popconfirm, Space, Table, Tag } from 'antd';
import type { SorterResult } from 'antd/es/table/interface';
import { useState } from 'react';
import type { ManagedUser, UserSort } from '../domain/ManagedUser';
import { actionsOn } from '../use-cases/actionsOn';
import type { ListRequest } from '../use-cases/listUsers';
import { Refused } from '../use-cases/Refused';
import type { UsersPage as Page } from '../use-cases/UsersGateway';
import {
  CreateUserModal,
  type EditUserForm,
  EditUserModal,
  type NewUserForm,
  PasswordModal,
} from './UserForms';

export type UsersActions = {
  loadPage: (request: ListRequest) => Promise<Page>;
  // My own role, from the backend (WADM.D4.US.J4.A1).
  loadMyRole: () => Promise<string>;
  // The roles a person with `role` may give (the platform roles).
  rolesGivenBy: (role: string | undefined) => string[];
  create: (values: NewUserForm) => Promise<void>;
  update: (account: ManagedUser, values: EditUserForm) => Promise<void>;
  setPassword: (
    account: ManagedUser,
    values: { password: string; passwordAgain: string },
  ) => Promise<void>;
  setActive: (account: ManagedUser, active: boolean) => Promise<void>;
  setAdmin: (account: ManagedUser, admin: boolean) => Promise<void>;
};

// Which form is open, and for which account.
type Open =
  | { form: 'create' }
  | { form: 'edit' | 'password'; account: ManagedUser }
  | undefined;

export default function UsersPage(actions: UsersActions) {
  const intl = useIntl();
  const t = (id: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);
  const queryClient = useQueryClient();
  const [request, setRequest] = useState<ListRequest>({
    page: 1,
    pageSize: 20,
  });
  const [open, setOpen] = useState<Open>();
  const [notice, setNotice] = useState<string>();
  const [problem, setProblem] = useState<string>();
  // TanStack Query keeps each page in memory, under what was asked for, and
  // my role (never in storage).
  const { data, isFetching } = useQuery({
    queryKey: ['users', request],
    queryFn: () => actions.loadPage(request),
  });
  const { data: myRole } = useQuery({
    queryKey: ['users', 'myRole'],
    queryFn: actions.loadMyRole,
  });

  // After any change: the form closes, and the table is asked for again.
  const done = (message?: string) => () => {
    setOpen(undefined);
    setNotice(message);
    setProblem(undefined);
    queryClient.invalidateQueries({ queryKey: ['users'] });
  };

  // A one-click action (switching, admin rights). A refusal shows above the
  // table; the table and my role are asked for again either way, so after a
  // 403 (my role may have changed meanwhile) the rows offer what my role now
  // allows (WADM.D4.US.J4.A1, WADM.D2.US.J2.A5).
  const act = (action: () => Promise<void>) => async () => {
    try {
      await action();
      done()();
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      setNotice(undefined);
      setProblem(t(error.message || 'users.notAllowed'));
      queryClient.invalidateQueries({ queryKey: ['users'] });
    }
  };

  const sortable = (key: UserSort) => ({
    key,
    sorter: true,
    sortOrder:
      request.sortBy === key
        ? request.order === 'desc'
          ? ('descend' as const)
          : ('ascend' as const)
        : null,
  });
  const when = (value: string) =>
    intl.formatDate(value, { dateStyle: 'medium' });

  return (
    <Card
      title={t('users.title')}
      extra={
        <Button type="primary" onClick={() => setOpen({ form: 'create' })}>
          {t('users.create.open')}
        </Button>
      }
    >
      {notice && (
        <Alert
          type="success"
          title={notice}
          closable
          style={{ marginBottom: 16 }}
        />
      )}
      {problem && (
        <Alert type="error" title={problem} style={{ marginBottom: 16 }} />
      )}
      <Table<ManagedUser>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.users ?? []}
        columns={[
          {
            title: t('users.username'),
            dataIndex: 'username',
            ...sortable('username'),
          },
          { title: t('users.email'), dataIndex: 'email' },
          { title: t('users.phoneNumber'), dataIndex: 'phoneNumber' },
          {
            title: t('users.role'),
            dataIndex: 'role',
            ...sortable('role'),
            render: (role: string) => t(`users.role.${role}`),
          },
          {
            title: t('users.active'),
            dataIndex: 'active',
            ...sortable('active'),
            render: (active: boolean) =>
              active ? (
                <Tag color="green">{t('users.on')}</Tag>
              ) : (
                <Tag>{t('users.off')}</Tag>
              ),
          },
          { title: t('users.description'), dataIndex: 'description' },
          {
            title: t('users.createdAt'),
            dataIndex: 'createdAt',
            ...sortable('createdAt'),
            render: when,
          },
          {
            title: t('users.updatedAt'),
            dataIndex: 'updatedAt',
            ...sortable('updatedAt'),
            render: when,
          },
          {
            title: t('users.actions'),
            key: 'actions',
            // Only what my role may do to this account (Step 4;
            // WADM.D2.US.J2.A5); each button named with the account, for a
            // screen reader and the tests.
            render: (_, account) => {
              const offered = actionsOn(myRole, account);
              const named = (id: string) =>
                t(id, { username: account.username });
              return (
                <Space wrap>
                  {offered.includes('edit') && (
                    <Button
                      size="small"
                      aria-label={named('users.edit.label')}
                      onClick={() => setOpen({ form: 'edit', account })}
                    >
                      {t('users.edit.open')}
                    </Button>
                  )}
                  {offered.includes('password') && (
                    <Button
                      size="small"
                      aria-label={named('users.password.label')}
                      onClick={() => setOpen({ form: 'password', account })}
                    >
                      {t('users.password.open')}
                    </Button>
                  )}
                  {offered.includes('switchOff') && (
                    <Popconfirm
                      title={named('users.switchOff.confirm')}
                      description={t('users.switchOff.what')}
                      okText={t('users.switchOff.open')}
                      onConfirm={act(() => actions.setActive(account, false))}
                    >
                      <Button
                        size="small"
                        danger
                        aria-label={named('users.switchOff.label')}
                      >
                        {t('users.switchOff.open')}
                      </Button>
                    </Popconfirm>
                  )}
                  {offered.includes('switchOn') && (
                    <Button
                      size="small"
                      aria-label={named('users.switchOn.label')}
                      onClick={act(() => actions.setActive(account, true))}
                    >
                      {t('users.switchOn.open')}
                    </Button>
                  )}
                  {offered.includes('makeAdmin') && (
                    <Button
                      size="small"
                      aria-label={named('users.makeAdmin.label')}
                      onClick={act(() => actions.setAdmin(account, true))}
                    >
                      {t('users.makeAdmin.open')}
                    </Button>
                  )}
                  {offered.includes('takeAdmin') && (
                    <Popconfirm
                      title={named('users.takeAdmin.confirm')}
                      okText={t('users.takeAdmin.ok')}
                      onConfirm={act(() => actions.setAdmin(account, false))}
                    >
                      <Button
                        size="small"
                        aria-label={named('users.takeAdmin.label')}
                      >
                        {t('users.takeAdmin.open')}
                      </Button>
                    </Popconfirm>
                  )}
                </Space>
              );
            },
          },
        ]}
        pagination={{
          current: request.page,
          pageSize: request.pageSize,
          total: data?.total ?? 0,
          showTotal: (total) => t('users.total', { total }),
        }}
        onChange={(pagination, _filters, sorter) => {
          const sort = sorter as SorterResult<ManagedUser>;
          setRequest({
            page: pagination.current,
            pageSize: pagination.pageSize,
            sortBy: sort.order ? (sort.columnKey as UserSort) : undefined,
            order: sort.order === 'descend' ? 'desc' : 'asc',
          });
        }}
      />
      {open?.form === 'create' && (
        <CreateUserModal
          roles={actions.rolesGivenBy(myRole)}
          create={actions.create}
          onDone={done()}
          onCancel={() => setOpen(undefined)}
        />
      )}
      {open?.form === 'edit' && (
        <EditUserModal
          account={open.account}
          update={(values) => actions.update(open.account, values)}
          onDone={done()}
          onCancel={() => setOpen(undefined)}
        />
      )}
      {open?.form === 'password' && (
        <PasswordModal
          account={open.account}
          setPassword={(values) => actions.setPassword(open.account, values)}
          onDone={done(
            t('users.password.done', { username: open.account.username }),
          )}
          onCancel={() => setOpen(undefined)}
        />
      )}
    </Card>
  );
}
