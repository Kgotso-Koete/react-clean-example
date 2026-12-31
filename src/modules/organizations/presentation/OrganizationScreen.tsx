// One organization's page with its controls (plan 6, Step 4): the page
// (OrganizationPage) plus what my role there offers me. On the organization:
// edit, invite, delete (WORG.D1.OM.J1.A2, A3, WORG.D2.OM.J2.A1). On each row:
// change its role, remove a member, cancel an invitation, or leave on my own
// (WORG.D3.OM.J3.A2 to A4, WORG.D2.OM.J2.A2). Removing, cancelling, leaving
// and deleting ask first. A refusal shows above the members; after any
// answer, the organization, my role and the members are asked for again, so
// after a 403 the page offers what my role now allows (WORG.D3.OM.J3.A6).
import { useIntl } from '@shared/i18n';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
} from 'antd';
import { useState } from 'react';
import type { Member } from '../domain/Member';
import type { Organization } from '../domain/Organization';
import { rolesGivenBy } from '../domain/organizationRoles';
import {
  memberActions,
  organizationActions,
} from '../use-cases/lookAfterOrganization';
import { Refused } from '../use-cases/Refused';
import OrganizationPage, { type OrganizationActions } from './OrganizationPage';

export type ScreenActions = OrganizationActions & {
  myUsername: () => Promise<string>;
  update: (
    organization: Organization,
    form: { name: string; description: string },
  ) => Promise<void>;
  delete: (organization: Organization) => Promise<void>;
  invite: (
    organization: Organization,
    form: { username: string; role: string },
  ) => Promise<void>;
  changeRole: (
    organization: Organization,
    member: Member,
    role: string,
  ) => Promise<void>;
  remove: (organization: Organization, member: Member) => Promise<void>;
  // After leaving or deleting: the organization is gone from my list.
  onGone: () => void;
};

type Open =
  | { form: 'edit' | 'invite' | 'delete' }
  | { form: 'role'; member: Member }
  | undefined;

export default function OrganizationScreen(actions: ScreenActions) {
  const intl = useIntl();
  const t = (id: string, values?: Record<string, string>) =>
    intl.formatMessage({ id }, values);
  const textOf = (message: string) =>
    intl.messages[message] ? t(message) : message;
  const queryClient = useQueryClient();
  const [open, setOpen] = useState<Open>();
  const [problem, setProblem] = useState<string>();
  const [form] = Form.useForm();
  const { data: me } = useQuery({
    queryKey: ['organizations', 'me'],
    queryFn: actions.myUsername,
  });

  const again = () =>
    queryClient.invalidateQueries({ queryKey: ['organizations'] });

  // Runs an action: on success, `after` (or the page asked for again); on a
  // refusal, its message at its field in an open form, or above the members.
  const run = async (
    action: () => Promise<void>,
    after: () => unknown = again,
  ) => {
    setProblem(undefined);
    try {
      await action();
      setOpen(undefined);
      after();
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      const fields = Object.entries(error.fields);
      if (open && fields.length > 0) {
        form.setFields(
          fields.map(([name, message]) => ({
            name,
            errors: [textOf(message)],
          })),
        );
        return;
      }
      setOpen(undefined);
      setProblem(textOf(error.message || 'organizations.notAllowed'));
      again();
    }
  };

  const modal = (
    organization: Organization,
    title: string,
    submit: string,
    onFinish: (values: any) => void,
    body: React.ReactNode,
  ) => (
    <Modal
      open
      title={title}
      onCancel={() => setOpen(undefined)}
      destroyOnHidden
      footer={
        <Button
          type="primary"
          danger={open?.form === 'delete'}
          onClick={() => form.submit()}
        >
          {submit}
        </Button>
      }
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        preserve={false}
        initialValues={{
          name: organization.name,
          description: organization.description,
          role: open?.form === 'role' ? open.member.role : 'member',
        }}
      >
        {body}
      </Form>
    </Modal>
  );

  return (
    <OrganizationPage
      load={actions.load}
      loadMembers={actions.loadMembers}
      notice={
        problem && (
          <Alert type="error" title={problem} style={{ marginBottom: 16 }} />
        )
      }
      extra={(organization) => {
        const offered = organizationActions(organization.role);
        const roles = rolesGivenBy(organization.role).map((role) => ({
          value: role,
          label: t(`organizations.role.${role}`),
        }));
        return (
          <Space>
            {offered.includes('edit') && (
              <Button onClick={() => setOpen({ form: 'edit' })}>
                {t('organizations.edit.open')}
              </Button>
            )}
            {offered.includes('invite') && (
              <Button
                type="primary"
                onClick={() => setOpen({ form: 'invite' })}
              >
                {t('organizations.invite.open')}
              </Button>
            )}
            {offered.includes('delete') && (
              <Button danger onClick={() => setOpen({ form: 'delete' })}>
                {t('organizations.delete.open')}
              </Button>
            )}
            {open?.form === 'edit' &&
              modal(
                organization,
                t('organizations.edit.title'),
                t('organizations.edit.submit'),
                (values) => run(() => actions.update(organization, values)),
                <>
                  <Form.Item name="name" label={t('organizations.name')}>
                    <Input />
                  </Form.Item>
                  <Form.Item
                    name="description"
                    label={t('organizations.description')}
                  >
                    <Input.TextArea rows={3} />
                  </Form.Item>
                </>,
              )}
            {open?.form === 'invite' &&
              modal(
                organization,
                t('organizations.invite.title'),
                t('organizations.invite.submit'),
                (values) =>
                  run(() =>
                    actions.invite(organization, {
                      username: values.username ?? '',
                      role: values.role,
                    }),
                  ),
                <>
                  <Form.Item
                    name="username"
                    label={t('organizations.members.username')}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item
                    name="role"
                    label={t('organizations.members.role')}
                  >
                    <Select options={roles} />
                  </Form.Item>
                </>,
              )}
            {open?.form === 'role' &&
              modal(
                organization,
                t('organizations.role.title', {
                  username: open.member.username,
                }),
                t('organizations.edit.submit'),
                (values) =>
                  run(() =>
                    actions.changeRole(organization, open.member, values.role),
                  ),
                <Form.Item name="role" label={t('organizations.members.role')}>
                  <Select options={roles} />
                </Form.Item>,
              )}
            {open?.form === 'delete' &&
              modal(
                organization,
                t('organizations.delete.title', { name: organization.name }),
                t('organizations.delete.submit'),
                (values) => {
                  if (values.confirm !== organization.name) {
                    form.setFields([
                      {
                        name: 'confirm',
                        errors: [t('organizations.delete.mismatch')],
                      },
                    ]);
                    return;
                  }
                  run(() => actions.delete(organization), actions.onGone);
                },
                <>
                  <Alert
                    type="warning"
                    title={t('organizations.delete.what')}
                    style={{ marginBottom: 16 }}
                  />
                  <Form.Item
                    name="confirm"
                    label={t('organizations.delete.confirm')}
                  >
                    <Input />
                  </Form.Item>
                </>,
              )}
          </Space>
        );
      }}
      rowActions={(organization, member) => {
        const offered = memberActions(organization.role, me, member);
        const named = (id: string) => t(id, { username: member.username });
        const confirmRemove = (
          id: string,
          ok: string,
          after: () => unknown = again,
        ) => (
          <Popconfirm
            title={named(`${id}.confirm`)}
            description={id.endsWith('leave') ? t(`${id}.what`) : undefined}
            okText={ok}
            onConfirm={() =>
              run(() => actions.remove(organization, member), after)
            }
          >
            <Button
              size="small"
              danger
              aria-label={
                id.endsWith('leave') ? undefined : named(`${id}.label`)
              }
            >
              {t(`${id}.open`)}
            </Button>
          </Popconfirm>
        );
        return (
          <Space>
            {offered.includes('changeRole') && (
              <Button
                size="small"
                aria-label={named('organizations.role.label')}
                onClick={() => setOpen({ form: 'role', member })}
              >
                {t('organizations.role.open')}
              </Button>
            )}
            {offered.includes('remove') &&
              confirmRemove(
                'organizations.remove',
                t('organizations.remove.open'),
              )}
            {offered.includes('cancel') &&
              confirmRemove(
                'organizations.cancel',
                t('organizations.cancel.ok'),
              )}
            {offered.includes('leave') &&
              confirmRemove(
                'organizations.leave',
                t('organizations.leave.ok'),
                actions.onGone,
              )}
          </Space>
        );
      }}
    />
  );
}
