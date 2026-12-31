// The sign-up page (plan 4, Step 4; WACC.D1.VI.J1.A1): the four fields, each
// showing its rule before anything is typed; a broken rule, or a value
// another account has, shown at its field, the other fields kept; a message
// that concerns no field above the form, with when to try again after too
// many attempts. On success it says the account is ready and offers a way to
// log in: signing up doesn't log anyone in. Outside the layout, open to a
// visitor (the module's declaration).
//
// Handed its use case by the module's main/ (SignUpRoute), as the profile
// page is.
import { useIntl } from '@shared/i18n';
import Link from '@shared/router/Link';
import { Alert, Button, Card, Form, Input, Result } from 'antd';
import { useState } from 'react';
import type { NewAccount } from '../use-cases/AccountGateway';
import { Refused } from '../use-cases/Refused';

type Props = {
  signUp: (account: NewAccount) => Promise<void>;
};

export default function SignUpPage({ signUp }: Props) {
  const intl = useIntl();
  const t = (id: string, values?: Record<string, number>) =>
    intl.formatMessage({ id }, values);
  // Our own rules give a translation id, the backend its own words.
  const textOf = (message: string) =>
    intl.messages[message] ? t(message) : message;
  const [form] = Form.useForm<NewAccount>();
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();

  const submit = async (account: NewAccount) => {
    setSending(true);
    setProblem(undefined);
    try {
      await signUp(account);
      setDone(true);
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      form.setFields(
        Object.entries(error.fields).map(([name, message]) => ({
          name: name as keyof NewAccount,
          errors: [textOf(message)],
        })),
      );
      if (Object.keys(error.fields).length === 0 && error.message) {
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

  if (done) {
    return (
      <Result
        status="success"
        title={t('accounts.signUp.done')}
        extra={<Link to="/login">{t('accounts.logIn.title')}</Link>}
      />
    );
  }

  return (
    <Card
      title={t('accounts.signUp.title')}
      style={{ maxWidth: 480, margin: '48px auto' }}
    >
      {problem && (
        <Alert type="error" title={problem} style={{ marginBottom: 16 }} />
      )}
      <Form form={form} layout="vertical" onFinish={submit}>
        <Form.Item
          name="username"
          label={t('accounts.profile.username')}
          extra={t('accounts.username.rule')}
        >
          <Input autoComplete="username" />
        </Form.Item>
        <Form.Item
          name="email"
          label={t('accounts.profile.email')}
          extra={t('accounts.email.rule')}
        >
          <Input autoComplete="email" />
        </Form.Item>
        <Form.Item
          name="phoneNumber"
          label={t('accounts.profile.phoneNumber')}
          extra={t('accounts.phoneNumber.rule')}
        >
          <Input autoComplete="tel" />
        </Form.Item>
        <Form.Item
          name="password"
          label={t('accounts.password.label')}
          extra={t('accounts.password.rule')}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={sending} block>
          {t('accounts.signUp.submit')}
        </Button>
      </Form>
    </Card>
  );
}
