<template>
	<view class="page">
		<view class="header">
			<view class="title">婚宴预订</view>
			<view class="subtitle">请选择婚宴日期、时段、场地和人数</view>
		</view>

		<scroll-view class="content" scroll-y="true">
			<view class="card">
				<view class="form-item">
					<view class="label">新人姓名 <text class="required">*</text></view>
					<input class="input" v-model="form.customerName" placeholder="请输入新人姓名" />
				</view>

				<view class="form-item">
					<view class="label">联系电话 <text class="required">*</text></view>
					<input class="input" v-model="form.customerPhone" type="number" maxlength="11" placeholder="请输入联系电话" />
				</view>

				<view class="form-item">
					<view class="label">婚宴日期 <text class="required">*</text></view>
					<picker mode="date" :value="form.bookingDate" :start="minDate" @change="onDateChange">
						<view class="picker-input">
							<text :class="form.bookingDate ? '' : 'placeholder'">{{ form.bookingDate || '请选择婚宴日期' }}</text>
							<text class="arrow">></text>
						</view>
					</picker>
				</view>

				<view class="form-item">
					<view class="label">时段 <text class="required">*</text></view>
					<picker mode="selector" :range="timeSlotOptions" :range-key="'label'" :value="timeSlotIndex" @change="onTimeSlotChange">
						<view class="picker-input">
							<text :class="form.timeSlot ? '' : 'placeholder'">{{ timeSlotLabel || '请选择时段' }}</text>
							<text class="arrow">></text>
						</view>
					</picker>
				</view>

				<view class="form-item">
					<view class="label">婚宴场地 <text class="required">*</text></view>
					<picker mode="selector" :range="venues" :range-key="'name'" :value="venueIndex" @change="onVenueChange" v-if="venues.length > 0">
						<view class="picker-input">
							<text :class="form.venueId ? '' : 'placeholder'">{{ venueName || '请选择场地' }}</text>
							<text class="arrow">></text>
						</view>
					</picker>
					<view class="picker-input" v-else>
						<text class="placeholder">场地加载中...</text>
					</view>
				</view>

				<view class="form-item">
					<view class="label">预计桌数 <text class="required">*</text></view>
					<input class="input" v-model="form.reservedTables" type="number" placeholder="请输入需要锁定的桌数" />
				</view>

				<view class="form-item">
					<view class="label">预计宾客人数 <text class="required">*</text></view>
					<input class="input" v-model="form.guestCount" type="number" placeholder="请输入预计宾客人数" />
				</view>

				<view class="form-item">
					<view class="label">备注</view>
					<textarea class="textarea" v-model="form.remark" placeholder="如婚礼主题、特殊需求等（选填）" maxlength="200" />
				</view>
			</view>
		</scroll-view>

		<view class="footer">
			<button class="primary-btn" @tap="submit" :disabled="submitting">
				{{ submitting ? '提交中...' : '提交婚宴预订' }}
			</button>
		</view>
	</view>
</template>

<script>
	import { get, post } from '@/utils/request.js'

	export default {
		data() {
			return {
				memberInfo: null,
				venues: [],
				venueIndex: -1,
				timeSlotIndex: -1,
				timeSlotOptions: [
					{ value: 'MORNING', label: '上午' },
					{ value: 'AFTERNOON', label: '下午' },
					{ value: 'EVENING', label: '晚上' }
				],
				form: {
					customerName: '',
					customerPhone: '',
					bookingDate: '',
					timeSlot: '',
					venueId: null,
					// 锁定桌数
					reservedTables: '',
					// 预计宾客人数
					guestCount: '',
					remark: ''
				},
				submitting: false
			}
		},
		computed: {
			minDate() {
				const today = new Date()
				const year = today.getFullYear()
				const month = String(today.getMonth() + 1).padStart(2, '0')
				const day = String(today.getDate()).padStart(2, '0')
				return `${year}-${month}-${day}`
			},
			venueName() {
				if (this.form.venueId && this.venues.length > 0) {
					const venue = this.venues.find(v => v.id == this.form.venueId)
					return venue ? venue.name : ''
				}
				return ''
			},
			timeSlotLabel() {
				if (this.form.timeSlot) {
					const option = this.timeSlotOptions.find(opt => opt.value === this.form.timeSlot)
					return option ? option.label : ''
				}
				return ''
			}
		},
		onLoad() {
			this.loadMemberInfo()
			this.loadVenues()
		},
		methods: {
			loadMemberInfo() {
				try {
					const info = uni.getStorageSync('memberInfo')
					if (info) {
						this.memberInfo = info
						if (info.name) {
							this.form.customerName = info.name
						}
						if (info.phone) {
							this.form.customerPhone = info.phone
						}
					}
				} catch (e) {
					console.error('加载会员信息失败:', e)
				}
			},

			// 加载场地列表：复用普通场地接口
			async loadVenues() {
				try {
					const venues = await get('/api/operation/venue/list', {}, { showLoading: true })
					if (Array.isArray(venues)) {
						this.venues = venues
						if (venues.length === 1) {
							this.form.venueId = venues[0].id
							this.venueIndex = 0
						}
					}
				} catch (error) {
					console.error('加载场地列表失败:', error)
				}
			},

			onDateChange(e) {
				this.form.bookingDate = e.detail.value
			},

			onTimeSlotChange(e) {
				const index = e.detail.value
				this.timeSlotIndex = index
				this.form.timeSlot = this.timeSlotOptions[index].value
			},

			onVenueChange(e) {
				const index = e.detail.value
				this.venueIndex = index
				this.form.venueId = this.venues[index].id
			},

			// 提交婚宴预订：POST /api/banquet/booking/create
			async submit() {
				if (!this.form.customerName || !this.form.customerName.trim()) {
					uni.showToast({ title: '请输入新人姓名', icon: 'none' })
					return
				}
				if (!this.form.customerPhone || this.form.customerPhone.length !== 11) {
					uni.showToast({ title: '请输入正确的联系电话', icon: 'none' })
					return
				}
				if (!this.form.bookingDate) {
					uni.showToast({ title: '请选择婚宴日期', icon: 'none' })
					return
				}
				if (!this.form.timeSlot) {
					uni.showToast({ title: '请选择时段', icon: 'none' })
					return
				}
				if (!this.form.venueId) {
					uni.showToast({ title: '请选择场地', icon: 'none' })
					return
				}
				if (!this.form.reservedTables || parseInt(this.form.reservedTables) <= 0) {
					uni.showToast({ title: '请输入正确的桌数', icon: 'none' })
					return
				}
				if (!this.form.guestCount || parseInt(this.form.guestCount) <= 0) {
					uni.showToast({ title: '请输入正确的宾客人数', icon: 'none' })
					return
				}
				if (this.submitting) return
				this.submitting = true

				try {
					const requestData = {
						customerName: this.form.customerName.trim(),
						customerPhone: this.form.customerPhone.trim(),
						bookingDate: this.form.bookingDate,
						timeSlot: this.form.timeSlot,
						venueId: this.form.venueId,
						// 锁定桌数（后端报错“锁定桌数必须大于0”，字段为 reservedTables）
						reservedTables: parseInt(this.form.reservedTables),
						guestCount: parseInt(this.form.guestCount),
						remark: this.form.remark ? this.form.remark.trim() : null,
						// 额外传 memberId，便于后端按会员查询“我的婚宴预订”（如果已支持）
						memberId: this.memberInfo && this.memberInfo.memberId ? this.memberInfo.memberId : null
					}

					const result = await post('/api/banquet/booking/create', requestData, { showLoading: true })
					console.log('婚宴预订成功:', result)

					uni.showToast({
						title: '预订已提交，等待门店确认',
						icon: 'success'
					})

					setTimeout(() => {
						uni.navigateBack()
					}, 1500)
				} catch (error) {
					console.error('提交婚宴预订失败:', error)
				} finally {
					this.submitting = false
				}
			}
		}
	}
</script>

<style>
	.page {
		min-height: 100vh;
		background-color: #F7F5F2;
		padding: 24rpx;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
	}

	.header {
		margin-bottom: 24rpx;
	}

	.title {
		font-size: 32rpx;
		color: #333333;
		margin-bottom: 4rpx;
	}

	.subtitle {
		font-size: 24rpx;
		color: #999999;
	}

	.card {
		background-color: #FFFFFF;
		border-radius: 24rpx;
		padding: 24rpx 28rpx;
		box-sizing: border-box;
	}

	.form-item {
		margin-bottom: 24rpx;
	}

	.label {
		font-size: 26rpx;
		color: #333333;
		margin-bottom: 12rpx;
	}

	.required {
		color: #FF4444;
	}

	.input {
		height: 80rpx;
		line-height: 80rpx;
		border-bottom-width: 1rpx;
		border-bottom-style: solid;
		border-bottom-color: #F0F0F0;
		font-size: 28rpx;
		padding: 0 8rpx;
		box-sizing: border-box;
	}

	.textarea {
		min-height: 120rpx;
		padding: 12rpx;
		border: 1rpx solid #F0F0F0;
		border-radius: 8rpx;
		font-size: 28rpx;
		box-sizing: border-box;
	}

	.picker-input {
		height: 80rpx;
		line-height: 80rpx;
		border-bottom-width: 1rpx;
		border-bottom-style: solid;
		border-bottom-color: #F0F0F0;
		font-size: 28rpx;
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0 8rpx;
		box-sizing: border-box;
	}

	.picker-input .placeholder {
		color: #999999;
	}

	.picker-input .arrow {
		color: #BBBBBB;
		font-size: 24rpx;
	}

	.footer {
		margin-top: auto;
		padding-top: 24rpx;
	}

	.primary-btn {
		width: 100%;
		height: 80rpx;
		line-height: 80rpx;
		border-radius: 999rpx;
		background-color: #C8A057;
		color: #FFFFFF;
		font-size: 28rpx;
	}
</style>