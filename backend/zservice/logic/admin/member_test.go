package admin

import (
	"context"
	"testing"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/test/gtest"

	"github.com/denghuo98/zzfast/internal/dao"
	"github.com/denghuo98/zzfast/internal/model/entity"
	"github.com/denghuo98/zzfast/web/zencrypt"
	"github.com/denghuo98/zzfast/zconsts"
	"github.com/denghuo98/zzfast/zschema/admin"
	"github.com/denghuo98/zzfast/zschema/zform"
	webSchema "github.com/denghuo98/zzfast/zschema/zweb"
	"github.com/denghuo98/zzfast/zservice"

	_ "github.com/gogf/gf/contrib/drivers/sqlite/v2"
)

// setupTestDBForMember 设置成员测试数据库
func setupTestDBForMember() {
	gdb.SetConfig(gdb.Config{
		"default": gdb.ConfigGroup{
			gdb.ConfigNode{
				Link: "sqlite::@file(:memory:)?cache=shared",
			},
		},
	})

	// 创建角色表（因为member依赖role）
	createRoleTableSQL := `
	CREATE TABLE zz_admin_role (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		name VARCHAR(255) NOT NULL,
		"key" VARCHAR(255) NOT NULL,
		remark TEXT,
		sort INTEGER DEFAULT 0,
		status INTEGER DEFAULT 0,
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
		updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);
	`

	// 创建成员表
	createMemberTableSQL := `
	CREATE TABLE zz_admin_member (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		dept_id INTEGER DEFAULT 0,
		real_name VARCHAR(255),
		username VARCHAR(255) NOT NULL,
		password_hash VARCHAR(255) NOT NULL,
		salt VARCHAR(255) NOT NULL,
		password_reset_token VARCHAR(255),
		avatar VARCHAR(255),
		sex INTEGER DEFAULT 0,
		email VARCHAR(255),
		mobile VARCHAR(255),
		last_active_at DATETIME,
		remark TEXT,
		status INTEGER DEFAULT 1,
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
		updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);
	`

	// 创建成员角色关联表
	createMemberRoleTableSQL := `
	CREATE TABLE zz_admin_member_role (
		member_id INTEGER NOT NULL,
		role_id INTEGER NOT NULL,
		PRIMARY KEY (member_id, role_id)
	);
	`

	ctx := gctx.New()
	_, err := g.DB().Exec(ctx, createRoleTableSQL)
	if err != nil {
		panic(err)
	}

	_, err = g.DB().Exec(ctx, createMemberTableSQL)
	if err != nil {
		panic(err)
	}

	_, err = g.DB().Exec(ctx, createMemberRoleTableSQL)
	if err != nil {
		panic(err)
	}

	// 创建测试角色（因为member需要关联role）
	testRole := admin.RoleEditInput{
		AdminRole: entity.AdminRole{
			Name:   "测试角色",
			Key:    "test_role",
			Remark: "用于测试的角色",
			Sort:   1,
			Status: 1,
		},
	}
	roleService := &sAdminRole{}
	_, err = roleService.Edit(ctx, testRole)
	if err != nil {
		panic(err)
	}

	// 注册角色服务
	zservice.RegisterAdminRole(roleService)
}

// cleanupTestDBForMember 清理成员测试数据库
func cleanupTestDBForMember() {
	ctx := gctx.New()
	// 删除表（注意顺序，先删除有外键依赖的表）
	g.DB().Exec(ctx, "DROP TABLE IF EXISTS zz_admin_member_role")
	g.DB().Exec(ctx, "DROP TABLE IF EXISTS zz_admin_member")
	g.DB().Exec(ctx, "DROP TABLE IF EXISTS zz_admin_role")
}

// newMemberTestCtx 创建用于 member Info 测试的登录上下文
func newMemberTestCtx(memberId int64, username string) context.Context {
	return context.WithValue(gctx.New(), zconsts.ContextHTTPKey, &webSchema.Context{
		Data: make(g.Map),
		User: &webSchema.Identity{
			Id:       memberId,
			Username: username,
		},
	})
}

func TestAdminMember_Info(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		setupTestDBForMember()
		defer cleanupTestDBForMember()

		ctx := gctx.New()
		s := &sAdminMember{}

		testRole, err := dao.AdminRole.Ctx(ctx).Where("key", "test_role").One()
		t.AssertNil(err)
		testRoleId := testRole["id"].Int64()

		devRole, err := (&sAdminRole{}).Edit(ctx, admin.RoleEditInput{
			AdminRole: entity.AdminRole{
				Name:   "开发角色",
				Key:    "dev_role",
				Remark: "开发人员角色",
				Sort:   2,
				Status: 1,
			},
		})
		t.AssertNil(err)

		memberInput := &admin.MemberEditInput{
			Username: "info_user",
			Password: "123456",
			RealName: "信息用户",
			RoleIds:  []int64{testRoleId, devRole.Id},
		}
		t.AssertNil(err)
		t.AssertNil(s.Edit(ctx, memberInput))

		info, err := s.Info(newMemberTestCtx(memberInput.Id, "info_user"))
		t.AssertNil(err)
		t.AssertNE(info, nil)
		t.Assert(len(info.Roles), 2)
		roleKeys := make([]string, 0, len(info.Roles))
		for _, role := range info.Roles {
			roleKeys = append(roleKeys, role.Key)
		}
		t.Assert(garray.NewStrArrayFrom(roleKeys).Contains("test_role"), true)
		t.Assert(garray.NewStrArrayFrom(roleKeys).Contains("dev_role"), true)

		orphanMemberInput := &admin.MemberEditInput{
			Username: "orphan_user",
			Password: "123456",
			RealName: "孤儿角色用户",
		}
		t.AssertNil(err)
		t.AssertNil(s.Edit(ctx, orphanMemberInput))
		_, err = g.DB().Exec(ctx, "INSERT INTO zz_admin_member_role(member_id, role_id) VALUES(?, ?)", orphanMemberInput.Id, 99999)
		t.AssertNil(err)

		orphanInfo, err := s.Info(newMemberTestCtx(orphanMemberInput.Id, "orphan_user"))
		t.AssertNil(err)
		t.AssertNE(orphanInfo, nil)
		t.Assert(orphanInfo.Roles != nil, true)
		t.Assert(len(orphanInfo.Roles), 0)
	})
}

func TestAdminMember_Edit(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		// 设置测试数据库
		setupTestDBForMember()
		defer cleanupTestDBForMember()

		ctx := gctx.New()
		s := &sAdminMember{}

		// 获取测试角色ID
		testRole, err := dao.AdminRole.Ctx(ctx).Where("name", "测试角色").One()
		t.AssertNil(err)
		roleId := testRole["id"].Int64()

		// 测试新增用户 - 正常情况
		t.Run("CreateMember", func(subT *testing.T) {
			input := &admin.MemberEditInput{
				Username: "testuser",
				Password: "123456",
				RealName: "测试用户",
				RoleIds:  []int64{roleId},
				Email:    "test@example.com",
				Mobile:   "13800138000",
				Sex:      1,
				Status:   1,
			}

			err := s.Edit(ctx, input)
			t.AssertNil(err)

			// 验证数据是否正确插入
			record, err := dao.AdminMember.Ctx(ctx).Where("username", "testuser").One()
			t.AssertNil(err)
			t.AssertNE(record, nil)
			t.Assert(record["username"], "testuser")
			t.Assert(record["real_name"], "测试用户")
			t.Assert(record["email"], "test@example.com")
			t.Assert(record["mobile"], "13800138000")
			t.Assert(record["sex"], 1)
			t.Assert(record["status"], 1)
			// 验证密码hash不为空
			t.Assert(record["password_hash"].String() != "", true)
			t.Assert(record["salt"].String() != "", true)
		})

		// 测试新增用户 - 账号为空
		t.Run("CreateMemberEmptyUsername", func(subT *testing.T) {
			input := &admin.MemberEditInput{
				Username: "", // 空账号
				Password: "123456",
				RealName: "测试用户2",
				RoleIds:  []int64{roleId},
			}

			err := s.Edit(ctx, input)
			t.AssertNE(err, nil)
			t.Assert(err.Error(), "账号不能为空")
		})

		// 测试新增用户 - 用户名重复
		t.Run("CreateMemberDuplicateUsername", func(subT *testing.T) {
			input := &admin.MemberEditInput{
				Username: "testuser", // 已存在的用户名
				Password: "123456",
				RealName: "测试用户重复",
				RoleIds:  []int64{roleId},
			}

			err := s.Edit(ctx, input)
			t.AssertNE(err, nil)
			t.Assert(err.Error(), "账号已存在，请更换一个")
		})

		// 测试新增用户 - 邮箱重复
		t.Run("CreateMemberDuplicateEmail", func(subT *testing.T) {
			input := &admin.MemberEditInput{
				Username: "testuser2",
				Password: "123456",
				RealName: "测试用户邮箱重复",
				RoleIds:  []int64{roleId},
				Email:    "test@example.com", // 已存在的邮箱
			}

			err := s.Edit(ctx, input)
			t.AssertNE(err, nil)
			t.Assert(err.Error(), "邮箱已存在，请更换一个")
		})

		// 测试新增用户 - 手机号重复
		t.Run("CreateMemberDuplicateMobile", func(subT *testing.T) {
			input := &admin.MemberEditInput{
				Username: "testuser3",
				Password: "123456",
				RealName: "测试用户手机号重复",
				RoleIds:  []int64{roleId},
				Mobile:   "13800138000", // 已存在的手机号
			}

			err := s.Edit(ctx, input)
			t.AssertNE(err, nil)
			t.Assert(err.Error(), "手机号码已存在，请更换一个")
		})

		// 测试新增用户 - 角色ID不存在
		t.Run("CreateMemberInvalidRoleId", func(subT *testing.T) {
			input := &admin.MemberEditInput{
				Username: "testuser4",
				Password: "123456",
				RealName: "测试用户无效角色",
				RoleIds:  []int64{99999}, // 不存在的角色ID
			}

			err := s.Edit(ctx, input)
			t.AssertNE(err, nil)
			t.Assert(err.Error(), "角色不存在")
		})

		// 获取已创建用户的ID用于更新测试
		existingUser, err := dao.AdminMember.Ctx(ctx).Where("username", "testuser").One()
		t.AssertNil(err)
		userId := existingUser["id"].Int64()

		// 测试更新用户 - 正常更新（不包含密码）
		t.Run("UpdateMember", func(subT *testing.T) {
			input := &admin.MemberEditInput{
				Id:       userId,
				Username: "testuser",
				RealName: "测试用户已更新",
				RoleIds:  []int64{roleId},
				Email:    "updated@example.com",
				Mobile:   "13800138001",
				Sex:      2,
				Remark:   "已更新",
			}

			err := s.Edit(ctx, input)
			t.AssertNil(err)

			// 验证数据是否正确更新
			record, err := dao.AdminMember.Ctx(ctx).WherePri(userId).One()
			t.AssertNil(err)
			t.Assert(record["real_name"], "测试用户已更新")
			t.Assert(record["email"], "updated@example.com")
			t.Assert(record["mobile"], "13800138001")
			t.Assert(record["sex"], 2)
			t.Assert(record["remark"], "已更新")
		})

		// 测试更新用户 - 更新密码
		t.Run("UpdateMemberPassword", func(subT *testing.T) {
			input := &admin.MemberEditInput{
				Id:       userId,
				Username: "testuser",
				Password: "newpassword123",
				RealName: "测试用户已更新",
			}

			err := s.Edit(ctx, input)
			t.AssertNil(err)

			// 验证密码是否正确更新
			record, err := dao.AdminMember.Ctx(ctx).WherePri(userId).One()
			t.AssertNil(err)
			// 密码hash应该改变
			t.Assert(record["password_hash"].String() != "", true)
		})

		// 测试更新用户 - 用户名重复
		t.Run("UpdateMemberDuplicateUsername", func(subT *testing.T) {
			// 先创建另一个用户
			input2 := &admin.MemberEditInput{
				Username: "testuser5",
				Password: "123456",
				RealName: "另一个用户",
				RoleIds:  []int64{roleId},
			}
			err := s.Edit(ctx, input2)
			t.AssertNil(err)

			// 尝试将第一个用户更新为与第二个用户相同的用户名
			input := &admin.MemberEditInput{
				Id:       userId,
				Username: "testuser5", // 已存在的用户名
				RealName: "测试用户用户名重复",
			}

			err = s.Edit(ctx, input)
			t.AssertNE(err, nil)
			t.Assert(err.Error(), "账号已存在，请更换一个")
		})
	})
}

func TestAdminMember_List(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		// 设置测试数据库
		setupTestDBForMember()
		defer cleanupTestDBForMember()

		ctx := gctx.New()
		s := &sAdminMember{}

		// 获取测试角色ID
		testRole, err := dao.AdminRole.Ctx(ctx).Where("name", "测试角色").One()
		t.AssertNil(err)
		roleId := testRole["id"].Int64()

		// 创建第二个角色用于测试多角色场景
		testRole2 := admin.RoleEditInput{
			AdminRole: entity.AdminRole{
				Name:   "开发角色",
				Key:    "dev_role",
				Remark: "开发人员角色",
				Sort:   2,
				Status: 1,
			},
		}
		roleService := &sAdminRole{}
		role2, err := roleService.Edit(ctx, testRole2)
		t.AssertNil(err)
		roleId2 := role2.Id

		// 创建超级管理员角色
		superAdminRole := admin.RoleEditInput{
			AdminRole: entity.AdminRole{
				Name:   "超级管理员",
				Key:    zconsts.SuperRoleKey, // 使用常量
				Remark: "超级管理员角色",
				Sort:   1,
				Status: 1,
			},
		}
		superRole, err := roleService.Edit(ctx, superAdminRole)
		t.AssertNil(err)
		superRoleId := superRole.Id

		// 创建超级管理员用户
		superAdminUser := &admin.MemberEditInput{
			Username: zconsts.DefaultSuperAdminUsername, // "superAdmin"
			Password: "super123",
			RealName: "超级管理员",
			RoleIds:  []int64{superRoleId},
			Email:    "super@example.com",
			Mobile:   "13800000000",
			Sex:      1,
			Status:   1,
		}
		err = s.Edit(ctx, superAdminUser)
		t.AssertNil(err)

		// 测试超级管理员用户被过滤
		t.Run("SuperAdminFiltered", func(subT *testing.T) {
			input := &admin.MemberListInput{
				PageReq: zform.PageReq{
					Page:    1,
					PerPage: 10,
				},
			}

			out, total, err := s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 0) // 总数也过滤掉超级管理员用户
			t.AssertNE(out, nil)
			t.Assert(len(out.List), 0) // 列表中过滤掉超级管理员用户
		})

		// 创建测试用户数据
		testMembers := []*admin.MemberEditInput{
			{
				Username: "admin",
				Password: "admin123",
				RealName: "管理员",
				RoleIds:  []int64{roleId},
				Email:    "admin@example.com",
				Mobile:   "13800000001",
				Sex:      1,
				Status:   1,
			},
			{
				Username: "developer",
				Password: "dev123",
				RealName: "开发人员",
				RoleIds:  []int64{roleId2},
				Email:    "dev@example.com",
				Mobile:   "13800000002",
				Sex:      1,
				Status:   1,
			},
			{
				Username: "tester",
				Password: "test123",
				RealName: "测试人员",
				RoleIds:  []int64{roleId, roleId2}, // 多角色
				Email:    "test@example.com",
				Mobile:   "13800000003",
				Sex:      2,
				Status:   2, // 禁用状态
			},
			{
				Username: "guest",
				Password: "guest123",
				RealName: "访客用户",
				RoleIds:  []int64{},
				Email:    "guest@example.com",
				Mobile:   "13800000004",
				Sex:      0,
				Status:   1,
			},
		}

		// 批量创建测试用户
		for _, member := range testMembers {
			err := s.Edit(ctx, member)
			t.AssertNil(err)
		}

		// 测试正常查询（无筛选条件）
		t.Run("ListAll", func(subT *testing.T) {
			input := &admin.MemberListInput{
				PageReq: zform.PageReq{
					Page:    1,
					PerPage: 10,
				},
			}

			out, total, err := s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 4) // 总数也过滤掉超级管理员用户
			t.AssertNE(out, nil)
			t.Assert(len(out.List), 4) // 列表中过滤掉超级管理员用户

			// 验证数据按 ID 降序排列
			for i := 0; i < len(out.List)-1; i++ {
				t.Assert(out.List[i].Id > out.List[i+1].Id, true)
			}
		})

		// 测试用户名筛选
		t.Run("FilterByUsername", func(subT *testing.T) {
			input := &admin.MemberListInput{
				PageReq: zform.PageReq{
					Page:    1,
					PerPage: 10,
				},
				Username: "dev",
			}

			out, total, err := s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 1)
			t.Assert(len(out.List), 1)
			t.Assert(out.List[0].Username, "developer")
		})

		// 测试真实姓名筛选
		t.Run("FilterByRealName", func(subT *testing.T) {
			input := &admin.MemberListInput{
				PageReq: zform.PageReq{
					Page:    1,
					PerPage: 10,
				},
				RealName: "测试",
			}

			out, total, err := s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 1)
			t.Assert(len(out.List), 1)
			t.Assert(out.List[0].RealName, "测试人员")
		})

		// 测试邮箱筛选
		t.Run("FilterByEmail", func(subT *testing.T) {
			input := &admin.MemberListInput{
				PageReq: zform.PageReq{
					Page:    1,
					PerPage: 10,
				},
				Email: "admin@",
			}

			out, total, err := s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 1)
			t.Assert(len(out.List), 1)
			t.Assert(out.List[0].Email, "admin@example.com")
		})

		// 测试手机号筛选
		t.Run("FilterByMobile", func(subT *testing.T) {
			input := &admin.MemberListInput{
				PageReq: zform.PageReq{
					Page:    1,
					PerPage: 10,
				},
				Mobile: "00002",
			}

			out, total, err := s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 1)
			t.Assert(len(out.List), 1)
			t.Assert(out.List[0].Mobile, "13800000002")
		})

		// 测试状态筛选
		t.Run("FilterByStatus", func(subT *testing.T) {
			// 查询启用状态的用户
			input := &admin.MemberListInput{
				PageReq: zform.PageReq{
					Page:    1,
					PerPage: 10,
				},
				Status: 1,
			}

			out, total, err := s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 3)         // 启用状态的用户总数（过滤掉超级管理员）
			t.Assert(len(out.List), 3) // 列表中过滤掉超级管理员
			for _, item := range out.List {
				t.Assert(item.Status, 1)
			}

			// 查询禁用状态的用户
			input.Status = 2
			out, total, err = s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 1)
			t.Assert(len(out.List), 1)
			t.Assert(out.List[0].Status, 2)
		})

		// 测试组合筛选
		t.Run("MultipleFilters", func(subT *testing.T) {
			input := &admin.MemberListInput{
				PageReq: zform.PageReq{
					Page:    1,
					PerPage: 10,
				},
				Username: "test",
				Status:   2,
			}

			out, total, err := s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 1)
			t.Assert(len(out.List), 1)
			t.Assert(out.List[0].Username, "tester")
			t.Assert(out.List[0].Status, 2)
		})

		// 测试分页功能
		t.Run("Pagination", func(subT *testing.T) {
			// 第一页，每页2条
			input := &admin.MemberListInput{
				PageReq: zform.PageReq{
					Page:    1,
					PerPage: 2,
				},
			}

			out, total, err := s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 4) // 总数过滤掉超级管理员用户
			t.Assert(len(out.List), 2)

			// 第二页，每页2条
			input.Page = 2
			out, total, err = s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 4)
			t.Assert(len(out.List), 2)

			// 第三页，每页2条
			input.Page = 3
			out, total, err = s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 4)
			t.Assert(len(out.List), 0)
		})

		// 测试 embedRoles 功能
		t.Run("EmbedRoles", func(subT *testing.T) {
			input := &admin.MemberListInput{
				PageReq: zform.PageReq{
					Page:    1,
					PerPage: 10,
				},
			}

			out, total, err := s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 4) // 总数过滤掉超级管理员用户

			// 验证每个用户的角色数据
			for _, item := range out.List {
				switch item.Username {
				case "admin":
					// admin 用户有1个角色
					t.Assert(len(item.RoleIds), 1)
					t.Assert(len(item.Roles), 1)
					t.Assert(item.RoleIds[0], roleId)
					t.Assert(item.Roles[0].Name, "测试角色")
					t.Assert(item.Roles[0].Key, "test_role")

				case "developer":
					// developer 用户有1个角色
					t.Assert(len(item.RoleIds), 1)
					t.Assert(len(item.Roles), 1)
					t.Assert(item.RoleIds[0], roleId2)
					t.Assert(item.Roles[0].Name, "开发角色")
					t.Assert(item.Roles[0].Key, "dev_role")

				case "tester":
					// tester 用户有2个角色
					t.Assert(len(item.RoleIds), 2)
					t.Assert(len(item.Roles), 2)
					// 验证角色ID包含两个角色
					roleIdsMap := make(map[int64]bool)
					for _, rid := range item.RoleIds {
						roleIdsMap[rid] = true
					}
					t.Assert(roleIdsMap[roleId], true)
					t.Assert(roleIdsMap[roleId2], true)

					// 验证角色详情
					roleNamesMap := make(map[string]bool)
					for _, role := range item.Roles {
						roleNamesMap[role.Name] = true
					}
					t.Assert(roleNamesMap["测试角色"], true)
					t.Assert(roleNamesMap["开发角色"], true)

				case "guest":
					// guest 用户没有角色
					t.Assert(len(item.RoleIds), 0)
					t.Assert(len(item.Roles), 0)
				}
			}
		})

		// 测试 embedRoles 的边界情况：空列表
		t.Run("EmbedRolesEmptyList", func(subT *testing.T) {
			input := &admin.MemberListInput{
				PageReq: zform.PageReq{
					Page:    1,
					PerPage: 10,
				},
				Username: "nonexistent",
			}

			out, total, err := s.List(ctx, input)
			t.AssertNil(err)
			t.Assert(total, 0)
			t.Assert(len(out.List), 0)
		})
	})
}

func TestAdminMember_UpdateProfileAndPassword(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		// 设置测试数据库
		setupTestDBForMember()
		defer cleanupTestDBForMember()

		ctx := gctx.New()
		s := &sAdminMember{}

		// 创建超级管理员角色
		superAdminRole := admin.RoleEditInput{
			AdminRole: entity.AdminRole{
				Name:   "超级管理员",
				Key:    zconsts.SuperRoleKey,
				Remark: "超级管理员角色",
				Sort:   1,
				Status: 1,
			},
		}
		roleService := &sAdminRole{}
		superRole, err := roleService.Edit(ctx, superAdminRole)
		t.AssertNil(err)
		superRoleId := superRole.Id

		// 创建超级管理员用户
		superAdminUser := &admin.MemberEditInput{
			Username: zconsts.DefaultSuperAdminUsername,
			Password: "super123",
			RealName: "超级管理员",
			RoleIds:  []int64{superRoleId},
			Email:    "super@example.com",
			Mobile:   "13800000000",
			Sex:      1,
			Status:   1,
		}
		err = s.Edit(ctx, superAdminUser)
		t.AssertNil(err)

		// 获取超级管理员用户ID
		superUserRecord, err := dao.AdminMember.Ctx(ctx).Where("username", zconsts.DefaultSuperAdminUsername).One()
		t.AssertNil(err)
		superUserId := superUserRecord["id"].Int64()

		// 测试 UpdateProfile - 超级管理员不能修改个人资料
		t.Run("UpdateProfileSuperAdmin", func(subT *testing.T) {
			input := &admin.MemberUpdateProfileInput{
				Id:       superUserId,
				RealName: "修改后的超级管理员",
				Email:    "newsuper@example.com",
				Mobile:   "13900000000",
				Sex:      2,
			}

			err := s.UpdateProfile(ctx, input)
			t.AssertNE(err, nil)
			t.Assert(err.Error(), "超级管理员资料不能修改")
		})

		// 测试 UpdatePassword - 超级管理员不能修改密码
		t.Run("UpdatePasswordSuperAdmin", func(subT *testing.T) {
			input := &admin.MemberUpdatePasswordInput{
				Id:          superUserId,
				OldPassword: "super123",
				NewPassword: "newpassword123",
			}

			err := s.UpdatePassword(ctx, input)
			t.AssertNE(err, nil)
			t.Assert(err.Error(), "超级管理员密码不能修改")
		})
	})
}

func TestAdminMember_ResetPassword(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		// 设置测试数据库
		setupTestDBForMember()
		defer cleanupTestDBForMember()

		ctx := gctx.New()
		s := &sAdminMember{}

		// 获取测试角色ID
		testRole, err := dao.AdminRole.Ctx(ctx).Where("name", "测试角色").One()
		t.AssertNil(err)
		roleId := testRole["id"].Int64()

		// 先创建一个测试用户
		editInput := &admin.MemberEditInput{
			Username: "resetuser",
			Password: "oldpassword",
			RealName: "重置密码用户",
			RoleIds:  []int64{roleId},
			Email:    "reset@example.com",
			Mobile:   "13900139000",
			Sex:      1,
			Status:   1,
		}
		err = s.Edit(ctx, editInput)
		t.AssertNil(err)

		// 获取创建的用户ID
		userRecord, err := dao.AdminMember.Ctx(ctx).Where("username", "resetuser").One()
		t.AssertNil(err)
		userId := userRecord["id"].Int64()

		// 测试重置密码 - 正常情况
		t.Run("ResetPassword", func(subT *testing.T) {
			input := &admin.MemberResetPasswordInput{
				Id: userId,
			}

			err := s.ResetPassword(ctx, input)
			t.AssertNil(err)

			// 验证密码是否被重置为默认密码
			updatedRecord, err := dao.AdminMember.Ctx(ctx).Where("id", userId).One()
			t.AssertNil(err)

			// 验证密码是否被重置为默认密码（bcrypt）
			passwordHash := updatedRecord["password_hash"].String()
			t.Assert(zencrypt.VerifyPassword("123456", passwordHash), true)
		})

		// 测试重置密码 - 用户不存在
		t.Run("ResetPasswordUserNotExist", func(subT *testing.T) {
			input := &admin.MemberResetPasswordInput{
				Id: 99999, // 不存在的用户ID
			}

			err := s.ResetPassword(ctx, input)
			t.AssertNE(err, nil)
			t.Assert(err.Error(), "用户不存在")
		})

		// 测试重置密码 - 用户ID为空
		t.Run("ResetPasswordEmptyId", func(subT *testing.T) {
			input := &admin.MemberResetPasswordInput{
				Id: 0,
			}

			err := s.ResetPassword(ctx, input)
			t.AssertNE(err, nil)
			t.Assert(err.Error(), "用户ID不能为空")
		})
	})
}
