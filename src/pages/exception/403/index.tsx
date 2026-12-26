import { Button, Card, Result } from 'antd';
import { useIntl } from '@/platform/i18n';
import Link from '@/platform/router/Link';

// The sentence comes from the selected language's messages, the same one the
// layout's own 403 shows (react-clean-example, plan 2, Decision 12); until
// plan 2's Step 4 it was this English, hard-coded.
export default () => {
  const intl = useIntl();
  return (
    <Card variant="borderless">
      <Result
        status="403"
        title="403"
        subTitle={intl.formatMessage({ id: 'pages.403.subTitle' })}
        extra={
          <Link to="/">
            <Button type="primary">Back to home</Button>
          </Link>
        }
      />
    </Card>
  );
};
