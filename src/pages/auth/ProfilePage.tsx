import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  KeyRound,
  Loader2,
  LogOut,
  Save,
  User as UserIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { changePassword, updateProfile } from '@/api/auth'
import { bindFileRelation } from '@/api/file'
import { getApiFilePreviewUrl } from '@/api/request'
import { MediaUploader } from '@/components/common/MediaUploader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/authStore'
import {
  ROLE_LABELS,
  type FileMetadataVO,
  type RoleCode,
} from '@/types/common'
import { formatDateTime } from '@/utils/format'
import { validatePassword } from '@/utils/validation'

export function ProfilePage({ mobile = false }: { mobile?: boolean }) {
  const { user, setUser, logout } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const activeTab =
    searchParams.get('tab') === 'password' ? 'password' : 'info'

  const [realName, setRealName] = useState(user?.realName ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [avatarFileId, setAvatarFileId] = useState<number | null>(
    user?.avatarFileId ?? null,
  )
  const [avatarFile, setAvatarFile] = useState<FileMetadataVO | null>(null)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)

  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  if (!user) {
    return null
  }

  const avatarSrc = avatarFileId
    ? getApiFilePreviewUrl(avatarFileId)
    : undefined
  const userInitial = (user.realName || user.username || '森').slice(0, 1)

  const handleTabChange = (value: string) => {
    setSearchParams(value === 'password' ? { tab: 'password' } : {}, {
      replace: true,
    })
  }

  const handleAvatarUploaded = async (file: FileMetadataVO) => {
    try {
      const bound = await bindFileRelation(file.id, {
        bizType: 'USER_AVATAR',
        bizId: user.id,
      })
      setAvatarFile(bound)
      setAvatarFileId(bound.id)
      toast.success('头像已上传并绑定，点击保存资料后生效')
    } catch (error) {
      setAvatarFile(file)
      setAvatarFileId(file.id)
      toast.error(
        error instanceof Error
          ? `头像绑定失败：${error.message}`
          : '头像绑定失败',
      )
    }
  }

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!realName.trim()) {
      setProfileError('真实姓名不能为空')
      return
    }
    const trimmedEmail = email.trim()
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setProfileError('邮箱格式不正确')
      return
    }
    const trimmedPhone = phone.trim()
    if (trimmedPhone && !/^[0-9+\-\s]{6,20}$/.test(trimmedPhone)) {
      setProfileError('联系电话格式不正确')
      return
    }

    setProfileError(null)
    setSavingProfile(true)
    try {
      const updated = await updateProfile({
        realName: realName.trim(),
        email: trimmedEmail || null,
        phone: trimmedPhone || null,
        avatarFileId,
      })
      setUser(updated)
      toast.success('个人资料已更新')
    } catch (error) {
      setProfileError(
        error instanceof Error ? error.message : '个人资料保存失败',
      )
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!oldPassword) {
      setPasswordError('请输入当前密码')
      return
    }
    const newPwdErr = validatePassword(newPassword)
    if (newPwdErr) {
      setPasswordError(newPwdErr)
      return
    }
    if (newPassword === oldPassword) {
      setPasswordError('新密码不能与当前密码相同')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('两次输入的新密码不一致')
      return
    }

    setPasswordError(null)
    setSavingPassword(true)
    try {
      await changePassword({ oldPassword, newPassword })
      toast.success('密码修改成功，当前会话已失效，请使用新密码重新登录')
      setUser(null)
      navigate(mobile ? '/m/login' : '/login', { replace: true })
    } catch (error) {
      setPasswordError(
        error instanceof Error ? error.message : '密码修改失败，请检查原密码',
      )
    } finally {
      setSavingPassword(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate(mobile ? '/m/login' : '/login', { replace: true })
  }

  return (
    <div className={cn('w-full space-y-4', !mobile && 'mx-auto max-w-3xl')}>
      <Card>
        <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3.5">
            <Avatar size="lg" className="size-14">
              {avatarSrc ? (
                <AvatarImage src={avatarSrc} alt={user.realName} />
              ) : null}
              <AvatarFallback className="bg-primary text-base font-bold text-primary-foreground">
                {userInitial}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-lg font-bold text-foreground">
                  {user.realName}
                </h1>
                {user.roles.map((code) => (
                  <Badge key={code} variant="secondary">
                    {ROLE_LABELS[code as RoleCode] ?? code}
                  </Badge>
                ))}
              </div>
              <div className="text-xs text-muted-foreground">
                账号：@{user.username} · 最近登录：
                {formatDateTime(user.lastLoginAt)}
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleLogout()}
            className="shrink-0 text-destructive hover:text-destructive"
          >
            <LogOut className="size-4" />
            <span>退出系统</span>
          </Button>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="info" className="flex-1 sm:flex-initial sm:px-4">
            <UserIcon className="size-4" />
            <span>基本信息</span>
          </TabsTrigger>
          <TabsTrigger
            value="password"
            className="flex-1 sm:flex-initial sm:px-4"
          >
            <KeyRound className="size-4" />
            <span>修改密码</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="info">
          <Card>
            <CardHeader>
              <CardTitle>个人基本资料</CardTitle>
              <CardDescription>
                修改姓名、联系方式或上传新头像，保存后将同步更新导航栏展示
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => void handleSaveProfile(e)}
                className="space-y-4"
              >
                {profileError ? (
                  <Alert variant="destructive">
                    <AlertCircle className="size-4" />
                    <AlertDescription>{profileError}</AlertDescription>
                  </Alert>
                ) : null}

                <div className="space-y-2">
                  <Label>头像设置</Label>
                  <MediaUploader
                    accept="image/*"
                    allowedExtensions={['jpg', 'jpeg', 'png', 'gif', 'webp']}
                    accessScope="PUBLIC"
                    value={avatarFile}
                    onUploaded={(file) => void handleAvatarUploaded(file)}
                    onRemove={() => {
                      setAvatarFile(null)
                      setAvatarFileId(null)
                    }}
                    label="上传新头像"
                    hint="支持 jpg/png/webp/gif 格式，单文件不超过 20 MB"
                  />
                  {!avatarFile && avatarFileId ? (
                    <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                      <span>当前已设置头像文件（ID: {avatarFileId}）</span>
                      <button
                        type="button"
                        onClick={() => setAvatarFileId(null)}
                        className="font-medium text-destructive hover:underline"
                      >
                        清除头像
                      </button>
                    </div>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-realname">真实姓名 *</Label>
                    <Input
                      id="profile-realname"
                      value={realName}
                      onChange={(e) => setRealName(e.target.value)}
                      placeholder="请输入姓名"
                      disabled={savingProfile}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-username">登录账号</Label>
                    <Input
                      id="profile-username"
                      value={user.username}
                      disabled
                      className="bg-muted/60"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-email">电子邮箱</Label>
                    <Input
                      id="profile-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="选填"
                      disabled={savingProfile}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-phone">联系电话</Label>
                    <Input
                      id="profile-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="选填"
                      disabled={savingProfile}
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={savingProfile}>
                    {savingProfile ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Save className="size-4" />
                    )}
                    <span>{savingProfile ? '保存中...' : '保存个人资料'}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="password">
          <Card>
            <CardHeader>
              <CardTitle>修改登录密码</CardTitle>
              <CardDescription>
                修改成功后当前服务端会话将立即失效，需要您使用新密码重新登录
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => void handleChangePassword(e)}
                className="space-y-4"
              >
                {passwordError ? (
                  <Alert variant="destructive">
                    <AlertCircle className="size-4" />
                    <AlertDescription>{passwordError}</AlertDescription>
                  </Alert>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="pwd-old">当前密码 *</Label>
                  <Input
                    id="pwd-old"
                    type="password"
                    autoComplete="current-password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder="请输入当前正在使用的密码"
                    disabled={savingPassword}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pwd-new">新密码 *</Label>
                  <Input
                    id="pwd-new"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="8-64位，须同时包含字母和数字"
                    disabled={savingPassword}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pwd-confirm">确认新密码 *</Label>
                  <Input
                    id="pwd-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="请再次输入新密码"
                    disabled={savingPassword}
                  />
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={savingPassword}>
                    {savingPassword ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <KeyRound className="size-4" />
                    )}
                    <span>
                      {savingPassword ? '提交修改中...' : '确认修改并重登'}
                    </span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
