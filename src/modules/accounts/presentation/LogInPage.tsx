// The log-in page (plan 4, Step 5; WACC.D1.VI.J2.A1): one field for the
// username or the email, and the password. A refusal is shown above the form
// (an unknown account and a wrong password read the same, the backend's
// "Invalid username or password."), at its field for an empty one, and with
// when to try again after too many attempts. Outside the layout, open to a
// visitor. Handed its use case, and what to do once logged in, by the
// module's main/ (LogInRoute).
import { useIntl } from '@shared/i18n';
import Link from '@shared/router/Link';
import { Alert, Button, Card, Form, Input } from 'antd';
import { useState } from 'react';
import type { LogInForm } from '../use-cases/logIn';
import { Refused } from '../use-cases/Refused';

type Props = {
  logIn: (form: LogInForm) => Promise<void>;
  // Called once the backend has started the session.
  onLoggedIn: () => Promise<void> | void;
  // Sent here because a session ended (plan 4, Step 6; WACC.D1.US.J1.A2).
  sessionEnded?: boolean;
  // Sent here after changing the password (plan 4, Step 7; WACC.D2.US.J3.A1).
  passwordChanged?: boolean;
};

export default function LogInPage({
  logIn,
  onLoggedIn,
  sessionEnded,
  passwordChanged,
}: Props) {
  const intl = useIntl();
  const t = (id: string, values?: Record<string, number>) =>
    intl.formatMessage({ id }, values);
  // Our own rules give a translation id, the backend its own words.
  const textOf = (message: string) =>
    intl.messages[message] ? t(message) : message;
  const [form] = Form.useForm<LogInForm>();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();

  const submit = async (values: LogInForm) => {
    setSending(true);
    setProblem(undefined);
    try {
      await logIn(values);
      await onLoggedIn();
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      form.setFields(
        Object.entries(error.fields).map(([name, message]) => ({
          name: name as keyof LogInForm,
          errors: [textOf(message)],
        })),
      );
      if (error.message) {
        setProblem(
          error.retryAfterSeconds === undefined
            ? textOf(error.message)
            : `${textOf(error.message)} ${t('accounts.tryAgainIn', {
                seconds: error.retryAfterSeconds,
              })}`,
        );
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <Card
      title={t('accounts.logIn.title')}
      style={{ maxWidth: 420, margin: '48px auto' }}
    >
      {passwordChanged && !problem && (
        <Alert
          type="success"
          title={t('accounts.logIn.passwordChanged')}
          style={{ marginBottom: 16 }}
        />
      )}
      {sessionEnded && !problem && (
        <Alert
          type="info"
          title={t('accounts.logIn.sessionEnded')}
          style={{ marginBottom: 16 }}
        />
      )}
      {problem && (
        <Alert type="error" title={problem} style={{ marginBottom: 16 }} />
      )}
      <Form form={form} layout="vertical" onFinish={submit}>
        <Form.Item name="identifier" label={t('accounts.logIn.identifier')}>
          <Input autoComplete="username" />
        </Form.Item>
        <Form.Item name="password" label={t('accounts.password.label')}>
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={sending} block>
          {t('accounts.logIn.title')}
        </Button>
      </Form>
      <p style={{ marginTop: 16 }}>
        {t('accounts.logIn.noAccount')}{' '}
        <Link to="/signup">{t('accounts.signUp.submit')}</Link>
      </p>
    </Card>
  );
}
