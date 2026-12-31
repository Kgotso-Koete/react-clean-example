// The profile page (plan 3, Step 7): one's own profile, and a form to change
// it (WACC.D2.US.J2.A1, A2). The presentation layer: it's handed its use
// cases by the module's main/ (ProfileRoute), as clean-react's factories hand
// each page its use cases (plan 3, finding 12), so it never imports the
// adapter, and a test can hand it the real ones or fakes (the boundary rule
// presentation-imports-no-infra-or-main).
//
// The profile is a TanStack Query query, as the app's other server data is
// (src/shared/queryClient.ts); after a save it holds what the backend
// returned. An error the backend or the rules give is shown at its field.
// The header's username, which reads upstream's /api/currentUser, follows in
// plan 4.
import { useIntl } from '@shared/i18n';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  Space,
  Spin,
} from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import type { Profile } from '../domain/Profile';
import type { ProfileForm } from '../use-cases/myProfile';
import { ProfileRefused } from '../use-cases/ProfileGateway';

type Props = {
  getProfile: () => Promise<Profile>;
  updateProfile: (before: Profile, form: ProfileForm) => Promise<Profile>;
};

// The query's key: one profile, one's own.
const PROFILE = ['accounts', 'my-profile'];

const when = (iso: string) => dayjs(iso).format('YYYY-MM-DD HH:mm');

export default function ProfilePage({ getProfile, updateProfile }: Props) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: PROFILE,
    queryFn: getProfile,
    retry: false,
  });
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<ProfileForm>();

  // An error's text: our own rules give a translation id, the backend its
  // own words.
  const textOf = (message: string) =>
    intl.messages[message] ? t(message) : message;

  if (profile.isPending) return <Spin />;
  if (profile.isError) {
    return <Alert type="error" title={t('accounts.profile.loadFailed')} />;
  }
  const me = profile.data;

  const startEditing = () => {
    form.setFieldsValue({
      username: me.username,
      email: me.email,
      phoneNumber: me.phoneNumber,
      description: me.description ?? '',
      currentPassword: '',
    });
    setSaved(false);
    setEditing(true);
  };

  const save = async (values: ProfileForm) => {
    setSaving(true);
    try {
      const after = await updateProfile(me, values);
      queryClient.setQueryData(PROFILE, after);
      setEditing(false);
      setSaved(true);
    } catch (error) {
      if (!(error instanceof ProfileRefused)) throw error;
      form.setFields([{ name: error.field, errors: [textOf(error.message)] }]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title={t('accounts.profile.title')}>
      {saved && (
        <Alert
          type="success"
          showIcon
          title={t('accounts.profile.saved')}
          style={{ marginBottom: 16 }}
        />
      )}
      {editing ? (
        <Form form={form} layout="vertical" onFinish={save}>
          <Form.Item name="username" label={t('accounts.profile.username')}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label={t('accounts.profile.email')}>
            <Input />
          </Form.Item>
          <Form.Item
            name="currentPassword"
            label={t('accounts.profile.currentPassword')}
            extra={t('accounts.profile.currentPasswordHelp')}
          >
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          <Form.Item
            name="phoneNumber"
            label={t('accounts.profile.phoneNumber')}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="description"
            label={t('accounts.profile.description')}
          >
            <Input.TextArea rows={4} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={saving}>
              {t('accounts.profile.save')}
            </Button>
            {me.description !== null && (
              <Button
                onClick={() =>
                  save({ ...form.getFieldsValue(), removeDescription: true })
                }
              >
                {t('accounts.profile.removeDescription')}
              </Button>
            )}
            <Button onClick={() => setEditing(false)}>
              {t('accounts.profile.cancel')}
            </Button>
          </Space>
        </Form>
      ) : (
        <>
          <Descriptions column={1} bordered>
            <Descriptions.Item label={t('accounts.profile.username')}>
              {me.username}
            </Descriptions.Item>
            <Descriptions.Item label={t('accounts.profile.email')}>
              {me.email}
            </Descriptions.Item>
            <Descriptions.Item label={t('accounts.profile.phoneNumber')}>
              {me.phoneNumber}
            </Descriptions.Item>
            <Descriptions.Item label={t('accounts.profile.description')}>
              <span style={{ whiteSpace: 'pre-wrap' }}>
                {me.description ?? t('accounts.profile.noDescription')}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label={t('accounts.profile.role')}>
              {me.role}
            </Descriptions.Item>
            <Descriptions.Item label={t('accounts.profile.createdAt')}>
              {when(me.createdAt)}
            </Descriptions.Item>
            <Descriptions.Item label={t('accounts.profile.updatedAt')}>
              {when(me.updatedAt)}
            </Descriptions.Item>
          </Descriptions>
          <Button
            type="primary"
            onClick={startEditing}
            style={{ marginTop: 16 }}
          >
            {t('accounts.profile.edit')}
          </Button>
        </>
      )}
    </Card>
  );
}
