# Custom Hooks Usage Guide

## useFollowList Hook

Custom hooks để quản lý danh sách followers và following một cách sạch sẽ và dễ bảo trì.

### Tổng quan

File `hooks/useFollowList.ts` cung cấp 2 custom hooks:
- `useFollowersList` - Quản lý danh sách followers
- `useFollowingList` - Quản lý danh sách following

### Lợi ích

✅ **Code sạch hơn**: Giảm 50+ dòng boilerplate code trong mỗi component  
✅ **Tái sử dụng**: Logic được chia sẻ giữa các màn hình  
✅ **Dễ bảo trì**: API thay đổi chỉ cần sửa ở một chỗ  
✅ **Type-safe**: Đầy đủ TypeScript types  
✅ **State quản lý tốt**: Xử lý loading, refreshing, pagination tự động  

---

## API Response Format

```typescript
{
  "page": 1,
  "limit": 10,
  "checkFollow": true,
  "total": 1,
  "totalPages": 1,
  "items": [
    {
      "id": "user-id",
      "fullName": "Võ Đức Trung",
      "nickName": "King Chef",
      "avatar": {
        "id": "avatar-id",
        "type": "IMAGE",
        "url": "path/to/avatar.jpeg"
      }
    }
  ]
}
```

---

## Sử dụng useFollowersList

### Import

```typescript
import { useFollowersList, type FollowUser } from '@/hooks/useFollowList';
```

### Trong Component

```typescript
export default function FollowersScreen() {
    const { userId } = useLocalSearchParams<{ userId: string }>();
    
    // Sử dụng hook
    const { 
        followers,      // Danh sách followers
        loading,        // Loading lần đầu
        refreshing,     // Đang refresh
        loadingMore,    // Đang load thêm
        hasMore,        // Còn dữ liệu không
        error,          // Lỗi nếu có
        loadFollowers,  // Load function
        refresh,        // Refresh function
        loadMore        // Load more function
    } = useFollowersList(userId);

    // Load khi mount
    useEffect(() => {
        loadFollowers(1);
    }, [loadFollowers]);

    return (
        <FlatList
            data={followers}
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={refresh}
                />
            }
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
        />
    );
}
```

---

## Sử dụng useFollowingList

### Import

```typescript
import { useFollowingList, type FollowUser } from '@/hooks/useFollowList';
```

### Trong Component

```typescript
export default function FollowingScreen() {
    const { userId } = useLocalSearchParams<{ userId: string }>();
    
    // Sử dụng hook
    const { 
        following,      // Danh sách following
        loading,        // Loading lần đầu
        refreshing,     // Đang refresh
        loadingMore,    // Đang load thêm
        hasMore,        // Còn dữ liệu không
        error,          // Lỗi nếu có
        loadFollowing,  // Load function
        refresh,        // Refresh function
        loadMore        // Load more function
    } = useFollowingList(userId);

    // Load khi mount
    useEffect(() => {
        loadFollowing(1);
    }, [loadFollowing]);

    // Initialize follow states
    useEffect(() => {
        if (following.length > 0) {
            const initialStates: Record<string, boolean> = {};
            following.forEach((user) => {
                initialStates[user.id] = true; // All are followed by default
            });
            setFollowingStates(initialStates);
        }
    }, [following]);

    return (
        <FlatList
            data={following}
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={refresh}
                />
            }
            onEndReached={loadMore}
        />
    );
}
```

---

## Type Definitions

### FollowUser
```typescript
type FollowUser = {
    id: string;
    fullName: string;
    nickName: string;
    avatar: {
        id: string;
        type: string;
        url: string;
    } | null;
    isFollowed?: boolean;
};
```

### FollowListResponse
```typescript
type FollowListResponse<T> = {
    page: number;
    limit: number;
    checkFollow?: boolean;
    total: number;
    totalPages: number;
    items: T[];
};
```

### FollowListData
```typescript
type FollowListData<T> = {
    page: number;
    limit: number;
    totalPages: number;
    items: T[];
    hasMore: boolean;
};
```

---

## Xử lý lỗi

Hook tự động xử lý lỗi và cập nhật state `error`:

```typescript
const { error } = useFollowersList(userId);

useEffect(() => {
    if (error) {
        Alert.alert('Error', error);
    }
}, [error]);
```

---

## Mở rộng trong tương lai

Nếu cần thêm hook cho Recipe data với `checkFollow`:

```typescript
// hooks/useRecipeData.ts
export function useRecipeData(recipeId: string) {
    const [checkFollow, setCheckFollow] = useState(false);
    const [total, setTotal] = useState(0);
    
    const loadRecipe = useCallback(async () => {
        const response = await getRecipeDetails(recipeId);
        setCheckFollow(response.checkFollow);
        setTotal(response.total);
    }, [recipeId]);
    
    return {
        checkFollow,
        total,
        loadRecipe
    };
}
```

---

## So sánh: Trước và Sau

### ❌ Trước (Manual State Management)
```typescript
const [followers, setFollowers] = useState([]);
const [loading, setLoading] = useState(true);
const [refreshing, setRefreshing] = useState(false);
const [page, setPage] = useState(1);
const [hasMore, setHasMore] = useState(true);
const [loadingMore, setLoadingMore] = useState(false);

const loadFollowers = useCallback(async (pageNum, isRefresh) => {
    if (isRefresh) {
        setRefreshing(true);
        setPage(1);
    } else if (pageNum === 1) {
        setLoading(true);
    } else {
        setLoadingMore(true);
    }
    
    try {
        const response = await getFollowers(userId, pageNum, 20);
        const items = response?.items || [];
        
        if (isRefresh || pageNum === 1) {
            setFollowers(items);
        } else {
            setFollowers(prev => [...prev, ...items]);
        }
        
        setHasMore(response.page < response.totalPages);
    } catch (error) {
        console.error('Failed to load followers', error);
    } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
    }
}, [userId]);
```

### ✅ Sau (Custom Hook)
```typescript
const { 
    followers, 
    loading, 
    refreshing, 
    loadingMore, 
    hasMore,
    loadFollowers, 
    refresh, 
    loadMore 
} = useFollowersList(userId);
```

**Kết quả**: Giảm từ ~50 dòng xuống còn ~8 dòng! 🎉
