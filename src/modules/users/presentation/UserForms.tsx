// The users page's three forms (plan 5, Step 3), each in a modal: creating an
// account (WADM.D2.US.J2.A1), correcting one (A2), and setting its password
// (A3). Each is handed what to send and what to do once it's done; a refusal
// shows at its field, or above the form (`Refused`, its message a translation
// id or the backend's own words).
import { useIntl } from '@shared/i18n';
import { Alert, Button, Form, Input, Modal, Select } from 'antd';
import { type ReactNode, useState } from 'react';
import type { ManagedUser } from '../domain/ManagedUser';
import { Refused } from '../use-cases/Refused';

// What every form shares: sending, then either closing or showing the
// refusal where it belongs.
function useSubmit<T extends object>(
  send: (values: T) => Promise<void>,
  onDone: () => void,
) {
  const intl = useIntl();
  const [form] = Form.useForm<T>();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const textOf = (message: string) =>
    intl.messages[message] ? intl.formatMessage({ id: message }) : message;

  const submit = async (values: T) => {
    setSending(true);
    setProblem(undefined);
    try {
      await send(values);
      onDone();
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      const fields = Object.entries(error.fields);
      form.setFields(
        fields.map(([name, message]) => ({
          name: name as any,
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
  return { form, sending, problem, submit };
}

function FormModal({
  title,
  submitText,
  sending,
  problem,
  onCancel,
  onSubmit,
  children,
}: {
  title: string;
  submitText: string;
  sending: boolean;
  problem?: string;
  onCancel: () => void;
  onSubmit: () => void;
  children: ReactNode;
}) {
  return (
    <Modal
      open
      title={title}
      onCancel={onCancel}
      destroyOnHidden
      footer={
        <Button type="primary" loading={sending} onClick={onSubmit}>
          {submitText}
        </Button>
      }
    >
      {problem && (
        <Alert type="error" title={problem} style={{ marginBottom: 16 }} />
      )}
      {children}
    </Modal>
  );
}

export type NewUserForm = {
  username: string;
  email: string;
  phoneNumber: string;
  password: string;
  passwordAgain: string;
  role: string;
};

// Creating an account: the roles offered are those my role may give
// (WADM.D2.US.J2.A1: `admin` only to a super admin).
export function CreateUserModal({
  roles,
  create,
  onDone,
  onCancel,
}: {
  roles: string[];
  create: (values: NewUserForm) => Promise<void>;
  onDone: () => void;
  onCancel: () => void;
}) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const { form, sending, problem, submit } = useSubmit(create, onDone);
  return (
    <FormModal
      title={t('users.create.title')}
      submitText={t('users.create.submit')}
      sending={sending}
      problem={problem}
      onCancel={onCancel}
      onSubmit={() => form.submit()}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={submit}
        initialValues={{ role: 'user' }}
      >
        <Form.Item name="username" label={t('users.username')}>
          <Input />
        </Form.Item>
        <Form.Item name="email" label={t('users.email')}>
          <Input />
        </Form.Item>
        <Form.Item name="phoneNumber" label={t('users.phoneNumber')}>
          <Input />
        </Form.Item>
        <Form.Item name="password" label={t('users.password')}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item name="passwordAgain" label={t('users.passwordAgain')}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item name="role" label={t('users.role')}>
          <Select
            options={roles.map((role) => ({
              value: role,
              label: t(`users.role.${role}`),
            }))}
          />
        </Form.Item>
      </Form>
    </FormModal>
  );
}

export type EditUserForm = {
  username: string;
  email: string;
  phoneNumber: string;
  description: string | null;
};

// Correcting an account's details; "Remove description" sends null.
export function EditUserModal({
  account,
  update,
  onDone,
  onCancel,
}: {
  account: ManagedUser;
  update: (values: EditUserForm) => Promise<void>;
  onDone: () => void;
  onCancel: () => void;
}) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const { form, sending, problem, submit } = useSubmit(update, onDone);
  return (
    <FormModal
      title={intl.formatMessage(
        { id: 'users.edit.title' },
        { username: account.username },
      )}
      submitText={t('users.edit.submit')}
      sending={sending}
      problem={problem}
      onCancel={onCancel}
      onSubmit={() => form.submit()}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={submit}
        initialValues={{
          username: account.username,
          email: account.email,
          phoneNumber: account.phoneNumber,
          description: account.description,
        }}
      >
        <Form.Item name="username" label={t('users.username')}>
          <Input />
        </Form.Item>
        <Form.Item name="email" label={t('users.email')}>
          <Input />
        </Form.Item>
        <Form.Item name="phoneNumber" label={t('users.phoneNumber')}>
          <Input />
        </Form.Item>
        <Form.Item name="description" label={t('users.description')}>
          <Input.TextArea rows={3} />
        </Form.Item>
        <Button onClick={() => form.setFieldValue('description', null)}>
          {t('users.edit.removeDescription')}
        </Button>
      </Form>
    </FormModal>
  );
}

// Setting an account's password, typed twice; the screen then says that the
// account's sessions have ended, as the backend ends them (P5-AD8).
export function PasswordModal({
  account,
  setPassword,
  onDone,
  onCancel,
}: {
  account: ManagedUser;
  setPassword: (values: {
    password: string;
    passwordAgain: string;
  }) => Promise<void>;
  onDone: () => void;
  onCancel: () => void;
}) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const { form, sending, problem, submit } = useSubmit(setPassword, onDone);
  return (
    <FormModal
      title={intl.formatMessage(
        { id: 'users.password.title' },
        { username: account.username },
      )}
      submitText={t('users.password.submit')}
      sending={sending}
      problem={problem}
      onCancel={onCancel}
      onSubmit={() => form.submit()}
    >
      <Form form={form} layout="vertical" onFinish={submit}>
        <Form.Item
          name="password"
          label={t('users.password.new')}
          extra={t('users.password.rule')}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item name="passwordAgain" label={t('users.password.again')}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </FormModal>
  );
}
