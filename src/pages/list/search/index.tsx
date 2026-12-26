import { PageContainer } from '@ant-design/pro-components';
import { Input } from 'antd';
import type { FC } from 'react';
import { Outlet, useLocation, useMatch, useNavigate } from 'react-router';

type SearchProps = {
  children?: React.ReactNode;
};

const tabList = [
  {
    key: 'articles',
    tab: '文章',
  },
  {
    key: 'projects',
    tab: '项目',
  },
  {
    key: 'applications',
    tab: '应用',
  },
];

const Search: FC<SearchProps> = () => {
  const location = useLocation();
  const match = useMatch(location.pathname);
  // Umi's `history.push` until plan 2's Step 7.
  const navigate = useNavigate();
  const handleTabChange = (key: string) => {
    const url =
      match?.pathname === '/'
        ? ''
        : match?.pathname.substring(0, match.pathname.lastIndexOf('/'));
    switch (key) {
      case 'articles':
        navigate(`${url}/articles`);
        break;
      case 'applications':
        navigate(`${url}/applications`);
        break;
      case 'projects':
        navigate(`${url}/projects`);
        break;
      default:
        break;
    }
  };

  const getTabKey = () => {
    const tabKey = location.pathname.substring(
      location.pathname.lastIndexOf('/') + 1,
    );
    if (tabKey && tabKey !== '/') {
      return tabKey;
    }
    return 'articles';
  };

  return (
    <PageContainer
      content={
        <div style={{ textAlign: 'center' }}>
          <Input.Search
            placeholder="请输入"
            enterButton="搜索"
            size="large"
            style={{ maxWidth: 522, width: '100%' }}
          />
        </div>
      }
      tabList={tabList}
      tabActiveKey={getTabKey()}
      onTabChange={handleTabChange}
    >
      <Outlet />
    </PageContainer>
  );
};

export default Search;
