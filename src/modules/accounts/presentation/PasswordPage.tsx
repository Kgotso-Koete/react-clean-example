// The password page (plan 4, Step 7; WACC.D2.US.J3.A1): the current password,
// the new one with its rules shown before typing, and the new one again. An
// error shows at its field (a wrong current password is the backend's 403,
// "Invalid password."), or above the form. On success the backend has ended
// every session, this one included; the page is handed what to do then
// (PasswordRoute: the login page, told so). Inside the layout.
import { useIntl } from '@shared/i18n';
import { Alert, Button, Card, Form, Input } from 'antd';
import { useState } from 'react';
import type { PasswordForm } from '../use-cases/changePassword';
import { Refused } from '../use-cases/Refused';

type Props = {
  changePassword: (form: PasswordForm) => Promise<void>;
  // Called once the password is changed, and every session has ended.
  onChanged: () => void;
};

export default function PasswordPage({ changePassword, onChanged }: Props) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  // Our own rules give a translation id, the backend its own words.
  const textOf = (message: string) =>
    intl.messages[message] ? t(message) : message;
  const [form] = Form.useForm<PasswordForm>();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();

  const submit = async (values: PasswordForm) => {
    setSending(true);
    setProblem(undefined);
    try {
      await changePassword(values);
      onChanged();
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      const fields = Object.entries(error.fields);
      form.setFields(
        fields.map(([name, message]) => ({
          name: name as keyof PasswordForm,
          errors: [textOf(message)],
        })),
      );
      if (fields.length === 0 && error.message) {
        setProblem(textOf(error.message));
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <Card title={t('accounts.password.title')} style={{ maxWidth: 480 }}>
      {problem && (
        <Alert type="error" title={problem} style={{ marginBottom: 16 }} />
      )}
      <Form form={form} layout="vertical" onFinish={submit}>
        <Form.Item
          name="currentPassword"
          label={t('accounts.profile.currentPassword')}
        >
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Form.Item
          name="newPassword"
          label={t('accounts.password.new')}
          extra={t('accounts.password.rule')}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item name="newPasswordAgain" label={t('accounts.password.again')}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={sending}>
          {t('accounts.password.submit')}
        </Button>
      </Form>
    </Card>
  );
}
