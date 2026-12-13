// Package zdiff provides a small, dependency-free diff engine for change
// history. It compares two arbitrary values (structs, maps, slices, scalars)
// and returns a flat, ordered list of field-level changes.
package zdiff

import (
	"encoding/json"
	"fmt"
	"math"
	"reflect"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/gogf/gf/v2/container/gvar"
	"github.com/gogf/gf/v2/encoding/gjson"
	"github.com/gogf/gf/v2/os/gtime"
)

// ChangeType is the kind of a field change.
type ChangeType string

const (
	// Add means the field only exists in the new value.
	Add ChangeType = "add"
	// Delete means the field only exists in the old value.
	Delete ChangeType = "delete"
	// Change means the field exists in both values but differs.
	Change ChangeType = "change"
)

// FieldChange describes one changed field.
type FieldChange struct {
	Path  string     `json:"path"`
	Label string     `json:"label"`
	Type  ChangeType `json:"type"`
	Old   any        `json:"old,omitempty"`
	New   any        `json:"new,omitempty"`

	// Kind is empty for a scalar field, "table" for an array of objects and
	// "list" for an array of primitive values.
	Kind  string     `json:"kind,omitempty"`
	Table *TableDiff `json:"table,omitempty"`
	List  *ListDiff  `json:"list,omitempty"`
}

// TableDiff is the diff of an array of objects rendered as a table.
type TableDiff struct {
	Columns []TableColumn `json:"columns"`
	Rows    []TableRow    `json:"rows"`
}

// TableColumn is one column of a detail table.
type TableColumn struct {
	Key   string `json:"key"`
	Label string `json:"label"`
}

// TableRow is one row of a detail table diff.
type TableRow struct {
	Index int                  `json:"index"`
	Key   string               `json:"key,omitempty"`
	Type  ChangeType           `json:"type"`
	Cells map[string]TableCell `json:"cells"`
}

// TableCell is one cell of a detail table row.
type TableCell struct {
	Type ChangeType `json:"type,omitempty"`
	Old  any        `json:"old,omitempty"`
	New  any        `json:"new,omitempty"`
}

// ListDiff is the diff of an array of primitive values.
type ListDiff struct {
	Added   []any `json:"added,omitempty"`
	Removed []any `json:"removed,omitempty"`
}

// Options controls diff behaviour. Zero values fall back to sensible defaults.
type Options struct {
	// Labels maps a field path to a human readable label.
	Labels map[string]string
	// IgnoreFields contains extra field names to skip (e.g. updated_at).
	IgnoreFields []string
	// MaskFields contains extra field names whose values should be masked.
	MaskFields []string
	// RowKeys maps a table field path to the field used to match rows.
	RowKeys map[string]string
	// HideColumns contains column keys that should not be shown in table diffs.
	HideColumns []string
	// MaxDepth is the maximum recursion depth. Default 5.
	MaxDepth int
	// MaxValueLength is the maximum length of a single value. Default 2000.
	MaxValueLength int
	// MaxBytes is the maximum JSON size of the whole diff. Default 64 KiB.
	MaxBytes int
}

const (
	defaultMaxDepth       = 5
	defaultMaxValueLength = 2000
	defaultMaxBytes       = 64 * 1024
	timeLayout            = "2006-01-02 15:04:05"
)

var defaultIgnoreFields = []string{
	"updated_at", "updatedAt", "update_time", "updateTime",
}

var defaultMaskFields = []string{
	"password", "password_hash", "passwordHash", "salt",
	"password_reset_token", "passwordResetToken",
	"token", "access_token", "accessToken",
	"refresh_token", "refreshToken", "secret",
}

// Diff compares oldValue and newValue and returns the changed fields.
func Diff(oldValue, newValue any, opts ...Options) []FieldChange {
	d := newDiffer(opts...)
	mergeLabels(d.labels, ExtractLabels(oldValue))
	mergeLabels(d.labels, ExtractLabels(newValue))
	d.walk(toGeneric(oldValue), toGeneric(newValue), "", 0)
	return d.finish()
}

// DiffAll returns every field of value as an add or delete change. It is used
// for create and delete operations.
func DiffAll(value any, changeType ChangeType, opts ...Options) []FieldChange {
	d := newDiffer(opts...)
	mergeLabels(d.labels, ExtractLabels(value))
	d.walkAll(toGeneric(value), "", 0, changeType)
	return d.finish()
}

// ExtractLabels returns field-path to label mappings discovered from struct
// tags (`description`, then `dc`).
func ExtractLabels(value any) map[string]string {
	out := make(map[string]string)
	walkLabels(reflect.ValueOf(value), "", out, 0)
	return out
}

type differ struct {
	opts    Options
	changes []FieldChange
	labels  map[string]string
}

func newDiffer(opts ...Options) *differ {
	var o Options
	if len(opts) > 0 {
		o = opts[0]
	}
	if o.MaxDepth <= 0 {
		o.MaxDepth = defaultMaxDepth
	}
	if o.MaxValueLength <= 0 {
		o.MaxValueLength = defaultMaxValueLength
	}
	if o.MaxBytes <= 0 {
		o.MaxBytes = defaultMaxBytes
	}
	labels := make(map[string]string)
	for k, v := range o.Labels {
		labels[k] = v
	}
	o.Labels = labels
	o.IgnoreFields = append(append([]string{}, defaultIgnoreFields...), o.IgnoreFields...)
	o.MaskFields = append(append([]string{}, defaultMaskFields...), o.MaskFields...)
	return &differ{opts: o, labels: labels}
}

func mergeLabels(target, source map[string]string) {
	for key, value := range source {
		if _, exists := target[key]; exists {
			continue
		}
		target[key] = value
	}
}

func (d *differ) walk(oldValue, newValue any, path string, depth int) {
	if d.isIgnored(path) {
		return
	}
	if depth > d.opts.MaxDepth {
		if oldValue != nil || newValue != nil {
			d.add(path, Change, oldValue, newValue)
		}
		return
	}
	if oldValue == nil && newValue == nil {
		return
	}
	if oldValue == nil {
		d.walkAll(newValue, path, depth, Add)
		return
	}
	if newValue == nil {
		d.walkAll(oldValue, path, depth, Delete)
		return
	}

	if oldMap, ok := oldValue.(map[string]any); ok {
		if newMap, ok := newValue.(map[string]any); ok {
			d.walkMap(oldMap, newMap, path, depth)
			return
		}
	}
	if oldSlice, ok := oldValue.([]any); ok {
		if newSlice, ok := newValue.([]any); ok {
			if isObjectArray(oldSlice, newSlice) {
				d.addTable(oldSlice, newSlice, path)
				return
			}
			if isPrimitiveArray(oldSlice, newSlice) {
				d.addList(oldSlice, newSlice, path)
				return
			}
			d.walkSlice(oldSlice, newSlice, path, depth)
			return
		}
	}

	if !equalScalar(oldValue, newValue) {
		d.add(path, Change, oldValue, newValue)
	}
}

func (d *differ) walkMap(oldMap, newMap map[string]any, path string, depth int) {
	keys := make([]string, 0, len(oldMap)+len(newMap))
	seen := make(map[string]struct{}, len(oldMap)+len(newMap))
	for k := range oldMap {
		if _, ok := seen[k]; !ok {
			seen[k] = struct{}{}
			keys = append(keys, k)
		}
	}
	for k := range newMap {
		if _, ok := seen[k]; !ok {
			seen[k] = struct{}{}
			keys = append(keys, k)
		}
	}
	sort.Strings(keys)

	for _, key := range keys {
		childPath := joinPath(path, key)
		oldValue, oldOK := oldMap[key]
		newValue, newOK := newMap[key]
		switch {
		case !oldOK:
			d.walkAll(newValue, childPath, depth+1, Add)
		case !newOK:
			d.walkAll(oldValue, childPath, depth+1, Delete)
		default:
			d.walk(oldValue, newValue, childPath, depth+1)
		}
	}
}

func (d *differ) walkSlice(oldSlice, newSlice []any, path string, depth int) {
	maxLen := len(oldSlice)
	if len(newSlice) > maxLen {
		maxLen = len(newSlice)
	}
	for i := 0; i < maxLen; i++ {
		childPath := fmt.Sprintf("%s[%d]", path, i)
		switch {
		case i >= len(oldSlice):
			d.walkAll(newSlice[i], childPath, depth+1, Add)
		case i >= len(newSlice):
			d.walkAll(oldSlice[i], childPath, depth+1, Delete)
		default:
			d.walk(oldSlice[i], newSlice[i], childPath, depth+1)
		}
	}
}

func (d *differ) walkAll(value any, path string, depth int, changeType ChangeType) {
	if d.isIgnored(path) || value == nil {
		return
	}
	if depth > d.opts.MaxDepth {
		d.add(path, changeType, value, value)
		return
	}
	switch v := value.(type) {
	case map[string]any:
		keys := make([]string, 0, len(v))
		for k := range v {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		for _, key := range keys {
			d.walkAll(v[key], joinPath(path, key), depth+1, changeType)
		}
	case []any:
		if isObjectArray(v) {
			if changeType == Delete {
				d.addTable(v, nil, path)
			} else {
				d.addTable(nil, v, path)
			}
			return
		}
		if isPrimitiveArray(v) {
			if changeType == Delete {
				d.addList(v, nil, path)
			} else {
				d.addList(nil, v, path)
			}
			return
		}
		for i, item := range v {
			d.walkAll(item, fmt.Sprintf("%s[%d]", path, i), depth+1, changeType)
		}
	default:
		if changeType == Delete {
			d.add(path, Delete, value, nil)
		} else {
			d.add(path, Add, nil, value)
		}
	}
}

func (d *differ) addTable(oldSlice, newSlice []any, path string) {
	oldRows := normalizeRows(oldSlice)
	newRows := normalizeRows(newSlice)
	if len(oldRows) == 0 && len(newRows) == 0 {
		return
	}

	keyField := d.rowKey(path, oldRows, newRows)
	oldByKey, oldOrder := indexRows(oldRows, keyField)
	newByKey, newOrder := indexRows(newRows, keyField)

	columns := d.tableColumns(path, keyField, newRows, oldRows)
	if len(columns) == 0 {
		return
	}

	rows := make([]TableRow, 0, len(newRows)+len(oldRows))
	for index, key := range newOrder {
		newRow := newRows[index]
		oldRow, exists := oldByKey[key]
		if !exists {
			rows = append(rows, d.tableRow(index, key, Add, columns, nil, newRow, path))
			continue
		}
		if change := d.compareRows(path, columns, oldRow, newRow); change {
			rows = append(rows, d.tableRow(index, key, Change, columns, oldRow, newRow, path))
		}
	}

	for index, key := range oldOrder {
		if _, exists := newByKey[key]; exists {
			continue
		}
		rows = append(rows, d.tableRow(index, key, Delete, columns, oldRows[index], nil, path))
	}
	if len(rows) == 0 {
		return
	}

	changeType := Change
	if len(oldRows) == 0 {
		changeType = Add
	} else if len(newRows) == 0 {
		changeType = Delete
	}
	d.changes = append(d.changes, FieldChange{
		Path:  path,
		Label: d.labelFor(path),
		Type:  changeType,
		Kind:  "table",
		Table: &TableDiff{
			Columns: columns,
			Rows:    rows,
		},
	})
}

func (d *differ) addList(oldSlice, newSlice []any, path string) {
	added, removed := listDiff(oldSlice, newSlice)
	if len(added) == 0 && len(removed) == 0 {
		return
	}
	changeType := Change
	if len(oldSlice) == 0 {
		changeType = Add
	} else if len(newSlice) == 0 {
		changeType = Delete
	}
	d.changes = append(d.changes, FieldChange{
		Path:  path,
		Label: d.labelFor(path),
		Type:  changeType,
		Kind:  "list",
		List: &ListDiff{
			Added:   added,
			Removed: removed,
		},
	})
}

func isObjectArray(slices ...[]any) bool {
	hasObject := false
	for _, slice := range slices {
		for _, value := range slice {
			if value == nil {
				continue
			}
			if _, ok := value.(map[string]any); !ok {
				return false
			}
			hasObject = true
		}
	}
	return hasObject
}

func isPrimitiveArray(slices ...[]any) bool {
	hasValue := false
	for _, slice := range slices {
		for _, value := range slice {
			if value == nil {
				continue
			}
			switch value.(type) {
			case map[string]any, []any:
				return false
			}
			hasValue = true
		}
	}
	return hasValue
}

func normalizeRows(slice []any) []map[string]any {
	rows := make([]map[string]any, 0, len(slice))
	for _, value := range slice {
		if row, ok := value.(map[string]any); ok {
			rows = append(rows, row)
		}
	}
	return rows
}

func (d *differ) rowKey(path string, oldRows, newRows []map[string]any) string {
	if d.opts.RowKeys != nil {
		if key, ok := d.opts.RowKeys[path]; ok {
			return key
		}
		if key, ok := d.opts.RowKeys[replaceIndexes(path)]; ok {
			return key
		}
	}
	for _, candidate := range []string{"id", "uid", "_id", "key", "code"} {
		if rowsHaveKey(oldRows, newRows, candidate) {
			return candidate
		}
	}
	return ""
}

func rowsHaveKey(oldRows, newRows []map[string]any, key string) bool {
	total := 0
	for _, rows := range [][]map[string]any{oldRows, newRows} {
		seen := make(map[string]struct{})
		for _, row := range rows {
			total++
			value, ok := row[key]
			if !ok || value == nil || fmt.Sprint(value) == "" {
				return false
			}
			keyValue := fmt.Sprint(value)
			if _, exists := seen[keyValue]; exists {
				return false
			}
			seen[keyValue] = struct{}{}
		}
	}
	return total > 0
}

func indexRows(rows []map[string]any, keyField string) (map[string]map[string]any, []string) {
	byKey := make(map[string]map[string]any, len(rows))
	order := make([]string, 0, len(rows))
	for index, row := range rows {
		key := fmt.Sprintf("#%d", index)
		if keyField != "" {
			key = fmt.Sprint(row[keyField])
		}
		if _, exists := byKey[key]; exists {
			key = fmt.Sprintf("%s#%d", key, index)
		}
		byKey[key] = row
		order = append(order, key)
	}
	return byKey, order
}

func (d *differ) tableColumns(path, keyField string, rowGroups ...[]map[string]any) []TableColumn {
	seen := make(map[string]struct{})
	columns := make([]TableColumn, 0)
	for _, rows := range rowGroups {
		for _, row := range rows {
			keys := make([]string, 0, len(row))
			for key := range row {
				keys = append(keys, key)
			}
			sort.Strings(keys)
			for _, key := range keys {
				if _, ok := seen[key]; ok {
					continue
				}
				if key == keyField && defaultHiddenColumn(key) {
					continue
				}
				if d.isIgnored(key) || containsString(d.opts.HideColumns, key) {
					continue
				}
				seen[key] = struct{}{}
				columns = append(columns, TableColumn{Key: key, Label: d.columnLabel(path, key)})
			}
		}
	}
	return columns
}

func (d *differ) columnLabel(path, key string) string {
	for _, candidate := range []string{path + "[]." + key, path + "." + key, key} {
		if label, ok := d.labels[candidate]; ok && label != "" {
			return label
		}
	}
	return key
}

func (d *differ) compareRows(path string, columns []TableColumn, oldRow, newRow map[string]any) bool {
	for _, column := range columns {
		oldValue, oldOK := oldRow[column.Key]
		newValue, newOK := newRow[column.Key]
		switch {
		case !oldOK && !newOK:
			continue
		case !oldOK || !newOK:
			return true
		default:
			if !equalValue(oldValue, newValue) {
				return true
			}
		}
	}
	return false
}

func (d *differ) tableRow(index int, key string, rowType ChangeType, columns []TableColumn, oldRow, newRow map[string]any, path string) TableRow {
	cells := make(map[string]TableCell, len(columns))
	for _, column := range columns {
		oldValue, oldOK := oldRow[column.Key]
		newValue, newOK := newRow[column.Key]
		masked := d.isMasked(path + "[]." + column.Key)
		cell := TableCell{}
		switch rowType {
		case Add:
			cell.Type = Add
			cell.New = d.cellValue(newValue, masked)
		case Delete:
			cell.Type = Delete
			cell.Old = d.cellValue(oldValue, masked)
		default:
			switch {
			case !oldOK:
				cell.Type = Add
				cell.New = d.cellValue(newValue, masked)
			case !newOK:
				cell.Type = Delete
				cell.Old = d.cellValue(oldValue, masked)
			case !equalValue(oldValue, newValue):
				cell.Type = Change
				cell.Old = d.cellValue(oldValue, masked)
				cell.New = d.cellValue(newValue, masked)
			default:
				cell.New = d.cellValue(newValue, masked)
			}
		}
		cells[column.Key] = cell
	}
	return TableRow{Index: index, Key: key, Type: rowType, Cells: cells}
}

func (d *differ) cellValue(value any, masked bool) any {
	if masked {
		return "******"
	}
	return d.formatValue(value, false)
}

func equalValue(a, b any) bool {
	if a == nil || b == nil {
		return a == nil && b == nil
	}
	switch a.(type) {
	case map[string]any, []any:
		return reflect.DeepEqual(a, b)
	}
	switch b.(type) {
	case map[string]any, []any:
		return reflect.DeepEqual(a, b)
	}
	return equalScalar(a, b)
}

func listDiff(oldSlice, newSlice []any) (added, removed []any) {
	oldCounts := make(map[string]int, len(oldSlice))
	for _, value := range oldSlice {
		oldCounts[canonical(value)]++
	}
	for _, value := range newSlice {
		key := canonical(value)
		if oldCounts[key] > 0 {
			oldCounts[key]--
			continue
		}
		added = append(added, value)
	}
	newCounts := make(map[string]int, len(newSlice))
	for _, value := range newSlice {
		newCounts[canonical(value)]++
	}
	for _, value := range oldSlice {
		key := canonical(value)
		if newCounts[key] > 0 {
			newCounts[key]--
			continue
		}
		removed = append(removed, value)
	}
	return added, removed
}

func defaultHiddenColumn(key string) bool {
	return key == "id" || key == "uid" || key == "_id"
}

func containsString(list []string, value string) bool {
	for _, item := range list {
		if item == value {
			return true
		}
	}
	return false
}

func (d *differ) add(path string, changeType ChangeType, oldValue, newValue any) {
	if path == "" {
		return
	}
	if changeType == Change && equalScalar(oldValue, newValue) {
		return
	}
	field := FieldChange{
		Path:  path,
		Label: d.labelFor(path),
		Type:  changeType,
	}
	masked := d.isMasked(path)
	switch changeType {
	case Add:
		field.New = d.formatValue(newValue, masked)
	case Delete:
		field.Old = d.formatValue(oldValue, masked)
	default:
		field.Old = d.formatValue(oldValue, masked)
		field.New = d.formatValue(newValue, masked)
	}
	d.changes = append(d.changes, field)
}

func (d *differ) formatValue(value any, masked bool) any {
	if value == nil {
		return nil
	}
	if masked {
		return "******"
	}
	if s, ok := value.(string); ok {
		return truncateString(s, d.opts.MaxValueLength)
	}
	encoded, err := json.Marshal(value)
	if err != nil {
		return truncateString(fmt.Sprint(value), d.opts.MaxValueLength)
	}
	if len(encoded) > d.opts.MaxValueLength {
		return truncateString(string(encoded), d.opts.MaxValueLength) + "…"
	}
	return value
}

func (d *differ) finish() []FieldChange {
	if len(d.changes) == 0 {
		return []FieldChange{}
	}
	return d.trim(d.changes)
}

func (d *differ) trim(changes []FieldChange) []FieldChange {
	if diffSize(changes) <= d.opts.MaxBytes {
		return changes
	}
	out := make([]FieldChange, len(changes))
	copy(out, changes)
	for _, limit := range []int{500, 200, 80} {
		for i := range out {
			out[i] = shrinkChange(out[i], limit)
		}
		if diffSize(out) <= d.opts.MaxBytes {
			return out
		}
	}
	// Table and list diffs are more valuable than dropping the whole entry;
	// trim their rows/items first.
	for diffSize(out) > d.opts.MaxBytes {
		reduced := false
		for i := range out {
			if out[i].Table != nil && len(out[i].Table.Rows) > 1 {
				out[i].Table.Rows = out[i].Table.Rows[:len(out[i].Table.Rows)-1]
				reduced = true
			}
			if out[i].List != nil {
				if len(out[i].List.Added) > 0 {
					out[i].List.Added = out[i].List.Added[:len(out[i].List.Added)-1]
					reduced = true
				} else if len(out[i].List.Removed) > 0 {
					out[i].List.Removed = out[i].List.Removed[:len(out[i].List.Removed)-1]
					reduced = true
				}
			}
		}
		if !reduced {
			break
		}
	}
	for len(out) > 1 && diffSize(out) > d.opts.MaxBytes {
		out = out[:len(out)-1]
	}
	return out
}

func shrinkChange(change FieldChange, limit int) FieldChange {
	change.Old = shrinkValue(change.Old, limit)
	change.New = shrinkValue(change.New, limit)
	if change.Table != nil {
		for i := range change.Table.Rows {
			for key, cell := range change.Table.Rows[i].Cells {
				cell.Old = shrinkValue(cell.Old, limit)
				cell.New = shrinkValue(cell.New, limit)
				change.Table.Rows[i].Cells[key] = cell
			}
		}
	}
	if change.List != nil {
		for i := range change.List.Added {
			change.List.Added[i] = shrinkValue(change.List.Added[i], limit)
		}
		for i := range change.List.Removed {
			change.List.Removed[i] = shrinkValue(change.List.Removed[i], limit)
		}
	}
	return change
}

func (d *differ) isIgnored(path string) bool {
	return matchField(path, d.opts.IgnoreFields)
}

func (d *differ) isMasked(path string) bool {
	return matchField(path, d.opts.MaskFields)
}

func (d *differ) labelFor(path string) string {
	if label, ok := d.labels[path]; ok && label != "" {
		return label
	}
	alt := replaceIndexes(path)
	if label, ok := d.labels[alt]; ok && label != "" {
		return label
	}
	name := lastField(path)
	if name == "" {
		return path
	}
	return name
}

func matchField(path string, fields []string) bool {
	name := normalizeField(lastField(path))
	if name == "" {
		return false
	}
	for _, field := range fields {
		if normalizeField(field) == name {
			return true
		}
	}
	return false
}

func normalizeField(field string) string {
	field = strings.TrimSpace(field)
	field = strings.ReplaceAll(field, "_", "")
	field = strings.ReplaceAll(field, "-", "")
	return strings.ToLower(field)
}

func lastField(path string) string {
	if idx := strings.LastIndex(path, "."); idx >= 0 {
		path = path[idx+1:]
	}
	if idx := strings.Index(path, "["); idx >= 0 {
		path = path[:idx]
	}
	return path
}

func replaceIndexes(path string) string {
	var b strings.Builder
	for i := 0; i < len(path); i++ {
		if path[i] != '[' {
			b.WriteByte(path[i])
			continue
		}
		end := strings.IndexByte(path[i:], ']')
		if end < 0 {
			b.WriteString(path[i:])
			break
		}
		b.WriteString("[]")
		i += end
	}
	return b.String()
}

func joinPath(parent, child string) string {
	if parent == "" {
		return child
	}
	return parent + "." + child
}

func equalScalar(a, b any) bool {
	return canonical(a) == canonical(b)
}

func canonical(value any) string {
	switch v := value.(type) {
	case nil:
		return "nil"
	case string:
		return "s:" + v
	case bool:
		if v {
			return "b:true"
		}
		return "b:false"
	case int:
		return "n:" + strconv.FormatInt(int64(v), 10)
	case int8:
		return "n:" + strconv.FormatInt(int64(v), 10)
	case int16:
		return "n:" + strconv.FormatInt(int64(v), 10)
	case int32:
		return "n:" + strconv.FormatInt(int64(v), 10)
	case int64:
		return "n:" + strconv.FormatInt(v, 10)
	case uint:
		return "n:" + strconv.FormatUint(uint64(v), 10)
	case uint8:
		return "n:" + strconv.FormatUint(uint64(v), 10)
	case uint16:
		return "n:" + strconv.FormatUint(uint64(v), 10)
	case uint32:
		return "n:" + strconv.FormatUint(uint64(v), 10)
	case uint64:
		return "n:" + strconv.FormatUint(v, 10)
	case float32:
		return "n:" + formatFloat(float64(v))
	case float64:
		return "n:" + formatFloat(v)
	default:
		return fmt.Sprintf("%T:%v", value, value)
	}
}

func formatFloat(v float64) string {
	if math.IsNaN(v) || math.IsInf(v, 0) {
		return strconv.FormatFloat(v, 'g', -1, 64)
	}
	if v == math.Trunc(v) && math.Abs(v) < 1e15 {
		return strconv.FormatInt(int64(v), 10)
	}
	return strconv.FormatFloat(v, 'g', -1, 64)
}

func truncateString(value string, limit int) string {
	if limit <= 0 {
		return value
	}
	runes := []rune(value)
	if len(runes) <= limit {
		return value
	}
	return string(runes[:limit]) + "…"
}

func shrinkValue(value any, limit int) any {
	if value == nil {
		return nil
	}
	if s, ok := value.(string); ok {
		return truncateString(s, limit)
	}
	encoded, err := json.Marshal(value)
	if err != nil {
		return value
	}
	if len(encoded) <= limit {
		return value
	}
	return truncateString(string(encoded), limit) + "…"
}

func diffSize(changes []FieldChange) int {
	encoded, err := json.Marshal(changes)
	if err != nil {
		return 0
	}
	return len(encoded)
}

// toGeneric converts arbitrary Go values into a JSON-friendly tree.
func toGeneric(value any) any {
	if value == nil {
		return nil
	}
	switch v := value.(type) {
	case *gtime.Time:
		if v == nil {
			return nil
		}
		return v.Format(timeLayout)
	case gtime.Time:
		return v.Format(timeLayout)
	case *time.Time:
		if v == nil {
			return nil
		}
		return v.Format(timeLayout)
	case time.Time:
		return v.Format(timeLayout)
	case []byte:
		return string(v)
	case *gjson.Json:
		if v == nil {
			return nil
		}
		return toGeneric(v.Interface())
	case *gvar.Var:
		if v == nil {
			return nil
		}
		return toGeneric(v.Interface())
	case json.RawMessage:
		var decoded any
		if err := json.Unmarshal(v, &decoded); err == nil {
			return toGeneric(decoded)
		}
		return string(v)
	}

	rv := reflect.ValueOf(value)
	if !rv.IsValid() {
		return nil
	}
	for rv.Kind() == reflect.Ptr || rv.Kind() == reflect.Interface {
		if rv.IsNil() {
			return nil
		}
		rv = rv.Elem()
	}

	switch rv.Kind() {
	case reflect.Struct:
		if rv.Type() == reflect.TypeOf(time.Time{}) {
			return rv.Interface().(time.Time).Format(timeLayout)
		}
		return structToMap(rv)
	case reflect.Map:
		out := make(map[string]any, rv.Len())
		iter := rv.MapRange()
		for iter.Next() {
			out[fmt.Sprint(iter.Key().Interface())] = toGeneric(iter.Value().Interface())
		}
		return out
	case reflect.Slice, reflect.Array:
		if rv.Kind() == reflect.Slice && rv.Type().Elem().Kind() == reflect.Uint8 {
			return string(rv.Bytes())
		}
		out := make([]any, 0, rv.Len())
		for i := 0; i < rv.Len(); i++ {
			out = append(out, toGeneric(rv.Index(i).Interface()))
		}
		return out
	case reflect.String:
		return rv.String()
	case reflect.Bool:
		return rv.Bool()
	case reflect.Int, reflect.Int8, reflect.Int16, reflect.Int32, reflect.Int64:
		return rv.Int()
	case reflect.Uint, reflect.Uint8, reflect.Uint16, reflect.Uint32, reflect.Uint64:
		return rv.Uint()
	case reflect.Float32, reflect.Float64:
		return rv.Float()
	}

	encoded, err := json.Marshal(value)
	if err == nil {
		var decoded any
		if err = json.Unmarshal(encoded, &decoded); err == nil {
			return decoded
		}
	}
	return fmt.Sprint(value)
}

func structToMap(rv reflect.Value) map[string]any {
	typ := rv.Type()
	out := make(map[string]any)
	for i := 0; i < rv.NumField(); i++ {
		field := typ.Field(i)
		if field.PkgPath != "" {
			continue
		}
		if field.Anonymous && field.Type.Kind() == reflect.Struct && field.Type != reflect.TypeOf(time.Time{}) {
			for key, value := range structToMap(rv.Field(i)) {
				out[key] = value
			}
			continue
		}
		name, ok := jsonFieldName(field)
		if !ok {
			continue
		}
		out[name] = toGeneric(rv.Field(i).Interface())
	}
	return out
}

func jsonFieldName(field reflect.StructField) (string, bool) {
	tag := field.Tag.Get("json")
	if tag == "-" {
		return "", false
	}
	if tag == "" {
		return field.Name, true
	}
	name := strings.Split(tag, ",")[0]
	if name == "" {
		name = field.Name
	}
	return name, true
}

func walkLabels(rv reflect.Value, path string, out map[string]string, depth int) {
	if depth > defaultMaxDepth || !rv.IsValid() {
		return
	}
	for rv.Kind() == reflect.Ptr || rv.Kind() == reflect.Interface {
		if rv.IsNil() {
			return
		}
		rv = rv.Elem()
	}
	switch rv.Kind() {
	case reflect.Struct:
		if rv.Type() == reflect.TypeOf(time.Time{}) || rv.Type() == reflect.TypeOf(gtime.Time{}) {
			return
		}
		typ := rv.Type()
		for i := 0; i < rv.NumField(); i++ {
			field := typ.Field(i)
			if field.PkgPath != "" {
				continue
			}
			if field.Anonymous && field.Type.Kind() == reflect.Struct && field.Type != reflect.TypeOf(time.Time{}) {
				walkLabels(rv.Field(i), path, out, depth+1)
				continue
			}
			name, ok := jsonFieldName(field)
			if !ok {
				continue
			}
			childPath := joinPath(path, name)
			label := field.Tag.Get("description")
			if label == "" {
				label = field.Tag.Get("dc")
			}
			if label != "" {
				out[childPath] = label
			}
			walkLabels(rv.Field(i), childPath, out, depth+1)
		}
	case reflect.Slice, reflect.Array:
		if rv.Type().Elem().Kind() == reflect.Struct {
			walkLabels(reflect.New(rv.Type().Elem()).Elem(), path+"[]", out, depth+1)
		}
	}
}
