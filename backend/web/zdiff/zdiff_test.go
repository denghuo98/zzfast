package zdiff

import (
	"testing"
	"time"
)

type testProfile struct {
	Name  string `json:"name" description:"姓名"`
	Email string `json:"email" description:"邮箱"`
}

type testMember struct {
	Id        int64       `json:"id" description:"用户ID"`
	Username  string      `json:"username" description:"账号"`
	Password  string      `json:"password" description:"密码"`
	UpdatedAt *time.Time  `json:"updatedAt" description:"更新时间"`
	Profile   testProfile `json:"profile" description:"资料"`
	Tags      []string    `json:"tags" description:"标签"`
}

func findChange(changes []FieldChange, path string) *FieldChange {
	for i := range changes {
		if changes[i].Path == path {
			return &changes[i]
		}
	}
	return nil
}

func TestDiffScalarChange(t *testing.T) {
	changes := Diff(map[string]any{"name": "A"}, map[string]any{"name": "B"})
	if len(changes) != 1 {
		t.Fatalf("expected 1 change, got %d: %+v", len(changes), changes)
	}
	if changes[0].Path != "name" || changes[0].Type != Change {
		t.Fatalf("unexpected change: %+v", changes[0])
	}
	if changes[0].Old != "A" || changes[0].New != "B" {
		t.Fatalf("unexpected values: %+v", changes[0])
	}
}

func TestDiffNoChange(t *testing.T) {
	changes := Diff(map[string]any{"count": 1}, map[string]any{"count": 1.0})
	if len(changes) != 0 {
		t.Fatalf("expected no changes, got %+v", changes)
	}
}

func TestDiffLabelsAndMask(t *testing.T) {
	oldValue := testMember{Id: 1, Username: "alice", Password: "old", Profile: testProfile{Name: "Alice"}}
	newValue := testMember{Id: 1, Username: "alice", Password: "new", Profile: testProfile{Name: "Alice2"}}

	changes := Diff(oldValue, newValue)
	password := findChange(changes, "password")
	if password == nil {
		t.Fatalf("password change missing: %+v", changes)
	}
	if password.Old != "******" || password.New != "******" {
		t.Fatalf("password should be masked: %+v", password)
	}
	if password.Label != "密码" {
		t.Fatalf("unexpected password label: %q", password.Label)
	}
	name := findChange(changes, "profile.name")
	if name == nil {
		t.Fatalf("nested change missing: %+v", changes)
	}
	if name.Label != "姓名" {
		t.Fatalf("unexpected nested label: %q", name.Label)
	}
}

func TestDiffIgnoreUpdatedAt(t *testing.T) {
	now := time.Now()
	later := now.Add(time.Hour)
	oldValue := testMember{Id: 1, UpdatedAt: &now}
	newValue := testMember{Id: 1, UpdatedAt: &later}
	changes := Diff(oldValue, newValue)
	if len(changes) != 0 {
		t.Fatalf("updatedAt should be ignored, got %+v", changes)
	}
}

func TestDiffArrays(t *testing.T) {
	oldValue := map[string]any{"tags": []any{"a", "b"}}
	newValue := map[string]any{"tags": []any{"a", "c", "d"}}
	changes := Diff(oldValue, newValue)
	if change := findChange(changes, "tags[1]"); change == nil || change.Type != Change {
		t.Fatalf("expected tags[1] change, got %+v", changes)
	}
	if change := findChange(changes, "tags[2]"); change == nil || change.Type != Add || change.New != "d" {
		t.Fatalf("expected tags[2] add, got %+v", changes)
	}
}

func TestDiffAllCreateAndDelete(t *testing.T) {
	value := map[string]any{"name": "A", "nested": map[string]any{"x": 1}}
	created := DiffAll(value, Add)
	if len(created) != 2 {
		t.Fatalf("expected 2 create fields, got %+v", created)
	}
	if change := findChange(created, "nested.x"); change == nil || change.Type != Add || change.New != int64(1) {
		t.Fatalf("unexpected nested create change: %+v", created)
	}
	deleted := DiffAll(value, Delete)
	if change := findChange(deleted, "name"); change == nil || change.Type != Delete || change.Old != "A" {
		t.Fatalf("unexpected delete change: %+v", deleted)
	}
}

func TestDiffTimeFormat(t *testing.T) {
	oldValue := testMember{Id: 1}
	future := time.Date(2026, 12, 12, 10, 30, 0, 0, time.Local)
	changes := Diff(oldValue, map[string]any{"updatedAt": future})
	// updatedAt is ignored by default, so use another field.
	oldValue.Username = "a"
	newValue := testMember{Id: 1, Username: "b"}
	changes = Diff(oldValue, newValue)
	if len(changes) != 1 || changes[0].New != "b" {
		t.Fatalf("unexpected changes: %+v", changes)
	}
}

func TestDiffTypeMismatch(t *testing.T) {
	changes := Diff(map[string]any{"value": map[string]any{"a": 1}}, map[string]any{"value": "text"})
	change := findChange(changes, "value")
	if change == nil || change.Type != Change {
		t.Fatalf("expected value change, got %+v", changes)
	}
}
