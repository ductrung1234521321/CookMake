# Auto-Load Follow Stats Feature

## Tính năng mới ✨

Khi vào màn hình **user-profile**, hệ thống tự động load API để lấy:

### 📊 Thông tin được load:

1. **Following Total** - Tổng số người mà user đang follow
2. **Followers Total** - Tổng số người follow user này  
3. **Check Follow** - Trạng thái người xem hiện tại có follow user này không

---

## Implementation Details

### 1. Custom Hook: `useFollowStats`

**File**: `/hooks/useFollowStats.ts`

Hook này tự động gọi API `getFollowers` và `getFollowing` với pagination tối thiểu (page 1, limit 1) để lấy:
- `total` counts từ response
- `checkFollow` flag

```typescript
const { stats, loading, error, reload } = useFollowStats(userId, currentUserId);

// stats = {
//   followersCount: number,
//   followingCount: number,
//   checkFollow: boolean
// }
```

### 2. Integration trong User Profile

**File**: `/app/user-profile.tsx`

```typescript
// Import hook
import { useFollowStats } from '@/hooks/useFollowStats';

// Sử dụng trong component
const { stats: followStats, loading: statsLoading, reload: reloadStats } = 
    useFollowStats(userId, currentUser?.id);

// Auto sync khi stats load xong
useEffect(() => {
    if (followStats) {
        setIsFollowed(followStats.checkFollow);
        setFollowersCount(followStats.followersCount);
        setFollowingCount(followStats.followingCount);
    }
}, [followStats]);
```

---

## API Flow

### Khi user vào profile:

```
1. Load getUserProfile
   ↓
2. Load getFollowers(userId, 1, 1) // Chỉ lấy page 1 để có total
   ↓
3. Load getFollowing(userId, 1, 1) // Chỉ lấy page 1 để có total
   ↓
4. Update UI với accurate stats + checkFollow
```

### API Response Format:

**getFollowers Response:**
```json
{
  "page": 1,
  "limit": 1,
  "checkFollow": true,     // ← User hiện tại có follow họ không
  "total": 150,            // ← Tổng số followers
  "totalPages": 150,
  "items": [...]           // ← Chỉ 1 item, không quan trọng
}
```

**getFollowing Response:**
```json
{
  "page": 1,
  "limit": 1,
  "checkFollow": false,
  "total": 89,             // ← Tổng số following
  "totalPages": 89,
  "items": [...]
}
```

---

## Benefits ✅

1. **Accurate Data**: Lấy trực tiếp từ API thay vì dựa vào cache
2. **Check Follow**: Biết chính xác người xem có follow user không
3. **Optimized**: Chỉ load 1 item per request để lấy totals
4. **Auto Reload**: Tự động reload sau khi follow/unfollow
5. **Error Handling**: Xử lý lỗi gracefully với fallback

---

## Usage Example

### Trong User Profile:

```typescript
// Hiển thị số followers/following
<TouchableOpacity 
    onPress={() => router.push(`/followers?userId=${userId}`)}
>
    <Text>{followersCount}</Text>  {/* ← Từ API */}
    <Text>Followers</Text>
</TouchableOpacity>

// Hiển thị nút follow/unfollow
<TouchableOpacity onPress={handleFollowToggle}>
    <Text>{isFollowed ? 'Unfollow' : 'Follow'}</Text>  {/* ← Từ checkFollow */}
</TouchableOpacity>
```

---

## Debug Console Logs

Khi vào profile, bạn sẽ thấy:

```
📊 Follow stats loaded: {
  followersCount: 150,
  followingCount: 89,
  checkFollow: true
}
```

---

## Next Steps (Optional)

Có thể mở rộng hook để:
- Cache kết quả để tránh load lại nhiều lần
- Add debounce cho reload
- Support offline mode với AsyncStorage
- Add loading skeleton cho stats area

---

## Files Changed

1. ✅ `/hooks/useFollowStats.ts` - New custom hook
2. ✅ `/app/user-profile.tsx` - Integrated hook
3. ✅ `/hooks/README.md` - Updated documentation

**Total Changes**: 3 files  
**Lines Added**: ~90 lines  
**Lines Removed**: ~5 lines  
**Net Impact**: More maintainable code with auto-loading stats
